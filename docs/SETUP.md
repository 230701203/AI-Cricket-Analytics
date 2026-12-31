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

New accounts are always `player`. To change one, run in the SQL Editor:

```sql
select public.admin_set_role('you@example.com', 'management', 'My Academy');
```

Roles: `management`, `coach`, `analyst`, `player`. The third argument (optional) puts the user in an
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

**On a computer:** `DATABASE_URL="..." npm run import:cricsheet`. Add `-- --dry-run` to count without writing.

The free plan allows 500 MB. Check the size under **Reports > Database** after the first import.

Match data is from Cricsheet, under the Open Data Commons Attribution License. The app will show this credit wherever the data appears.

## Gemini (AI analysis)

1. Create a key at https://aistudio.google.com/apikey.
2. In Supabase, open Edge Functions, then Secrets, and add `GEMINI_API_KEY`. `GEMINI_MODEL` is optional (default `gemini-3.8-flash`).
3. Deploy the function: `supabase functions deploy ai`.

Never put the key in `.env` or the repository.
