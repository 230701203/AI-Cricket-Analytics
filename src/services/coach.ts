/** Finds which teams and players a question is about, so their real figures can be sent along. */

const words = (text: string) => ` ${text.toLowerCase().replace(/[^a-z0-9]+/g, " ")} `;

export function mentionedTeams<T extends { name: string }>(question: string, teams: T[]) {
  const q = words(question);
  return teams.filter((t) => q.includes(words(t.name)));
}

/** A full name matches, or else a surname (names look like "V Kohli" or "Babar Azam"). */
export function mentionedPlayers<T extends { full_name: string }>(
  question: string,
  players: T[],
  limit = 6,
) {
  const q = words(question);
  const full = players.filter((p) => q.includes(words(p.full_name)));
  if (full.length > 0) return full.slice(0, limit);
  return players
    .filter((p) => {
      const surname = p.full_name.split(" ").at(-1) ?? "";
      return surname.length > 2 && q.includes(words(surname));
    })
    .slice(0, limit);
}
