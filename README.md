# Cricket Genius Hub

Cricket analytics and team management app: React, TypeScript, Tailwind, Supabase and (later stages) Google Gemini.

> Rebuild in progress. Teams, players, matches and analysis still use built-in **sample data**, and saves stay
> in the browser. These are replaced module by module; do not treat current figures as real statistics.

## Run it

```bash
npm install
cp .env.example .env   # see docs/SETUP.md
npm run dev
```

## Checks

```bash
npm run typecheck
npm test
npm run build
```

## Layout (MVC)

| Folder | Role |
| --- | --- |
| `src/models` | Types, validation schemas, data access |
| `src/services` | Pure cricket rules (no UI, no network) |
| `src/controllers` | Hooks and route guards joining views to models |
| `src/views` | Reusable components and layout |
| `src/routes` | Pages (TanStack Router file routes). Page logic moves into controllers as each module is rebuilt |
| `src/lib` | Supabase client and utilities |
| `supabase/migrations` | Database schema and security rules |
| `supabase/tests` | Database security tests (`npm run test:db`) |

## Secrets

Only the Supabase URL and publishable key belong in `.env`. Add `GEMINI_API_KEY` and `CRICKETDATA_API_KEY` as
Supabase Edge Function secrets and never commit them.

## Roadmap

- [x] 1. Cleanup and MVC foundation
- [x] 2. Supabase schema, login, roles, security rules
- [x] 3. Cricsheet import and statistics
- [x] 4. Teams and players
- [ ] 5. Dashboard and analytics (built on real data; awaiting a signed-in check)
- [ ] 6. Matches, tournaments, scoring (built; awaiting a signed-in check)
- [ ] 7. Squad and Playing XI (built; awaiting a signed-in check)
- [ ] 8. Pitch, opponent and winner prediction with Gemini (built; awaiting a live AI test)
- [ ] 9. Player development and training (built; awaiting a live AI test)
- [ ] 10. Coach assistant and match summaries (built; awaiting a live AI test)
- [ ] 11. Practice auction (built; awaiting a signed-in check)
- [ ] 12. Live scores (built; needs a CricketData key and a live check)
- [ ] 13. Reports and PDF export (built; awaiting a signed-in check)
- [ ] 14. Testing, documentation, deployment

Match data: [Cricsheet](https://cricsheet.org), Open Data Commons Attribution License.
