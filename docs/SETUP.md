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
