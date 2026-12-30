/** Writes one parsed match in a single transaction. Safe to run again for the same match. */
import type { Client } from "pg";
import { TRACKED_TEAMS, type ParsedMatch } from "./parse";

async function teamId(db: Client, name: string): Promise<string> {
  const res = await db.query(
    `insert into public.teams (name, short_name, country, is_tracked)
     values ($1, upper(left($1, 3)), $1, $2)
     on conflict (name) do update set name = excluded.name returning id`,
    [name, TRACKED_TEAMS.includes(name)],
  );
  return res.rows[0].id;
}

export async function loadMatch(db: Client, m: ParsedMatch): Promise<void> {
  await db.query("begin");
  try {
    const teams: Record<string, string> = {
      [m.home]: await teamId(db, m.home),
      [m.away]: await teamId(db, m.away),
    };

    let venueId: string | null = null;
    if (m.venue) {
      const res = await db.query(
        `insert into public.venues (name, city) values ($1, $2)
         on conflict (name) do update set city = coalesce(excluded.city, venues.city) returning id`,
        [m.venue.name, m.venue.city],
      );
      venueId = res.rows[0].id;
    }

    const matchRes = await db.query(
      `insert into public.matches (created_by, source, external_id, format, scheduled_at, status,
         home_team_id, away_team_id, venue_id, overs, toss_winner_id, toss_decision,
         winner_team_id, result_text, last_synced_at)
       values (null, 'cricsheet', $1, $2, $3, 'completed', $4, $5, $6, $7, $8, $9, $10, $11, now())
       on conflict (source, external_id) do update set
         winner_team_id = excluded.winner_team_id, result_text = excluded.result_text,
         venue_id = excluded.venue_id, last_synced_at = now()
       returning id`,
      [
        m.external_id,
        m.format,
        `${m.date}T00:00:00Z`,
        teams[m.home],
        teams[m.away],
        venueId,
        m.overs,
        m.toss_winner ? teams[m.toss_winner] : null,
        m.toss_decision,
        m.winner ? teams[m.winner] : null,
        m.result_text,
      ],
    );
    const matchId: string = matchRes.rows[0].id;

    // A player's team follows their most recent match, whatever order files arrive in.
    const playerRes = await db.query(
      `insert into public.players (cricsheet_id, full_name, team_id, country)
       select p.cricsheet_id, p.full_name, p.team_id, p.country
       from jsonb_to_recordset($1) as p(cricsheet_id text, full_name text, team_id uuid, country text)
       on conflict (cricsheet_id) do update set
         team_id = case when exists (
           select 1 from public.player_match_stats s join public.matches x on x.id = s.match_id
           where s.player_id = players.id and x.scheduled_at > $2
         ) then players.team_id else excluded.team_id end
       returning id, cricsheet_id`,
      [
        JSON.stringify(m.players.map((p) => ({ ...p, team_id: teams[p.team], country: p.team }))),
        `${m.date}T00:00:00Z`,
      ],
    );
    const ids = new Map<string, string>(playerRes.rows.map((r) => [r.cricsheet_id, r.id]));
    const pid = (key: string | null) => (key ? (ids.get(key) ?? null) : null);

    await db.query("delete from public.innings where match_id = $1", [matchId]);
    await db.query("delete from public.player_match_stats where match_id = $1", [matchId]);

    for (const inn of m.innings) {
      const res = await db.query(
        `insert into public.innings (match_id, number, batting_team_id, bowling_team_id, runs, wickets, balls, extras, is_complete)
         values ($1, $2, $3, $4, $5, $6, $7, $8, true) returning id`,
        [
          matchId,
          inn.number,
          teams[inn.batting],
          teams[inn.bowling],
          inn.runs,
          inn.wickets,
          inn.balls,
          inn.extras,
        ],
      );
      const rows = inn.balls_log.map(
        ({ batter, non_striker, bowler, fielder, dismissed, ...ball }) => ({
          ...ball,
          innings_id: res.rows[0].id,
          batter_id: pid(batter),
          non_striker_id: pid(non_striker),
          bowler_id: pid(bowler),
          fielder_id: pid(fielder),
          dismissed_player_id: pid(dismissed),
        }),
      );
      const columns =
        "innings_id, over_number, ball_number, batter_id, non_striker_id, bowler_id, fielder_id, runs_off_bat, extra_runs, extra_type, wides, noballs, byes, legbyes, penalty, is_wicket, wicket_type, dismissed_player_id";
      await db.query(
        `insert into public.balls (${columns}) select ${columns} from jsonb_populate_recordset(null::public.balls, $1)`,
        [JSON.stringify(rows)],
      );
    }

    const columns =
      "match_id, player_id, innings_number, batted, runs, balls_faced, fours, sixes, was_out, balls_bowled, runs_conceded, wickets, catches";
    await db.query(
      `insert into public.player_match_stats (${columns}) select ${columns} from jsonb_populate_recordset(null::public.player_match_stats, $1)`,
      [
        JSON.stringify(
          m.stats.map(({ player, ...s }) => ({ ...s, match_id: matchId, player_id: pid(player) })),
        ),
      ],
    );
    await db.query("commit");
  } catch (error) {
    await db.query("rollback");
    throw error;
  }
}
