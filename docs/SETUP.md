# Supabase setup

Use a **new** Supabase project (free plan). Do not reuse the old Lovable one: the database schema has changed.

1. Create a project at https://supabase.com/dashboard.
2. Create the tables. Either:
   - open **SQL Editor** and run each file in `supabase/migrations/` in name order, or
   - run `npx supabase login`, `npx supabase link --project-ref <ref>` and `npx supabase db push`.
3. Under **Authentication > URL Configuration**, set the Site URL to where the app runs
   (`http://localhost:5173` locally) and add `http://localhost:5173/**` to the redirect URLs.
4. Copy `.env.example` to `.env` and fill in the project URL and **publishable** key
   (Project Settings > API keys). Never put the secret or service-role key in `.env`.
5. `npm install && npm run dev`, then create your account on the sign-in page.

## Roles

People sign up as `coach` or `player`, or enter as a `guest`. A guest can look around, keep
their own details and matches under **My game**, and ask its coach up to 10 questions a day (200 a day
for all guests together). Guests cannot save anything else or use the other AI features.

**Switch on guest access:** in Supabase, open **Authentication > Sign In / Providers** and turn on
**Allow anonymous sign-ins**.

Coach and player accounts see only their own saved work. To give someone another role, run in the
SQL Editor:

```sql
select public.admin_set_role('you@example.com', 'management', 'My Academy');
```

Roles: `management`, `coach`, `analyst`, `player`, `guest`. The third argument (optional) puts the user in an
organisation. Management can read, but not change, the work of others in the same organisation.

## Testing the database rules

`npm run test:db` applies the migrations to a temporary local Postgres and checks the security rules.
It needs Postgres 15 or newer installed. It does not touch your Supabase project.

## Import match data

The importer loads the last three years of men's Tests, ODIs and T20Is involving India, Australia,
England, Pakistan or New Zealand from [Cricsheet](https://cricsheet.org). Running it again updates
matches without duplicating them.

It needs your database connection string: in Supabase, click **Connect** and copy the **Session pooler**
string, then put your database password in it. Treat it like a password.

**On GitHub (works from a phone):**

1. In the repository, open **Settings > Secrets and variables > Actions** and add a secret named
   `DATABASE_URL` with that string.
2. Open **Actions > Import Cricsheet matches > Run workflow**. The button appears once the workflow
   is merged into `main`.

Once merged, it also runs by itself every Monday. GitHub pauses scheduled runs after 60 days without
repository activity; turn them back on from the **Actions** tab.

**On a computer:** `DATABASE_URL="..." npm run import:cricsheet`. Add `-- --dry-run` to count without writing.

The free plan allows 500 MB. Check the size under **Reports > Database** after the first import.

Match data is from Cricsheet, under the Open Data Commons Attribution License. Keep this credit if you share the data.

## AI analysis

1. Create a key at https://aistudio.google.com/apikey.
2. In Supabase, open Edge Functions, then Secrets, and add `GEMINI_API_KEY`. `GEMINI_MODEL` is optional (default `gemini-3.5-flash-lite`).
3. Deploy the functions: `npx supabase functions deploy ai` and `npx supabase functions deploy live`.

Never put the key in `.env` or the repository.

## Live scores (CricketData.org)

Add `CRICKETDATA_API_KEY` under Edge Function secrets. **Known problem:** CricketData resets connections
from Supabase, so the page currently shows an error instead of scores.

As a workaround, fetch from your own computer. Create a file called `.env.sync` in the project folder
(git ignores it):

```
DATABASE_URL=your Session pooler string with the password
CRICKETDATA_API_KEY=your key
```

Then run `npm run sync:live` once, or `npm run sync:live -- --watch` to repeat every 30 minutes while
that terminal stays open. Scores are only as fresh as the last run.

## Deploy the website (Vercel, free)

1. At https://vercel.com, choose **Add New > Project** and import this repository. The framework is Vite.
2. Add the environment variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`, then deploy.
3. In Supabase, under **Authentication > URL Configuration**, set the Site URL to your Vercel address and
   add `https://your-app.vercel.app/**` to the redirect URLs.

`vercel.json` sends every path to the app, so reloading a page works.
