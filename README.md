# Cricket Genius Hub

Cricket analytics and team management for the men's international sides of India, Australia, England,
Pakistan and New Zealand: React, TypeScript, Tailwind, Supabase, with AI analysis.

## Features

- My game: everyday players and teams record their details and matches and ask an AI coach, as guests if they like
- Teams and players, dashboard and analytics from imported international matches
- Your own matches and tournaments with ball-by-ball scoring and points tables
- Playing XI suggestion, opponent and pitch analysis, results-based win estimate
- Player development, training plans, AI coach, match summaries, practice auction
- PDF reports
- Live scores (see the known limit below)

Statistics are calculated from stored matches. The AI only explains them.

## Known limits

- **Live scores do not work yet:** CricketData.org resets connections from Supabase Edge Functions. Workaround: `npm run sync:live` (docs/SETUP.md).
- Match history is refreshed by a weekly import (Mondays), so the newest results can be a few days behind.
- The win estimate is based on past results only, so treat it as a guide.

## Run it

```bash
npm install
cp .env.example .env   # full steps: docs/SETUP.md
npm run dev
```

## Checks

```bash
npm run typecheck
npm run lint
npm test
npm run test:db   # needs Postgres 15+
npm run build
```

## Layout (MVC)

| Folder | Role |
| --- | --- |
| `src/models` | Types, validation schemas, data access |
| `src/services` | Pure cricket rules (no UI, no network) |
| `src/controllers` | Hooks and route guards joining views to models |
| `src/views` | Reusable components and layout |
| `src/routes` | Pages (TanStack Router file routes) |
| `src/lib` | Supabase client and utilities |
| `supabase/migrations` | Database schema and security rules |
| `supabase/tests` | Database security tests (`npm run test:db`) |

## Secrets

Only the Supabase URL and publishable key belong in `.env`. Add `GEMINI_API_KEY` and `CRICKETDATA_API_KEY` as
Supabase Edge Function secrets and never commit them.

Match data: [Cricsheet](https://cricsheet.org), Open Data Commons Attribution License.
