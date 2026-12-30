insert into public.teams (name, short_name, country, accent, flag, is_tracked) values
  ('India', 'IND', 'India', '#1d4ed8', '🇮🇳', true),
  ('Australia', 'AUS', 'Australia', '#eab308', '🇦🇺', true),
  ('England', 'ENG', 'England', '#dc2626', '🏴󠁧󠁢󠁥󠁮󠁧󠁿', true),
  ('Pakistan', 'PAK', 'Pakistan', '#16a34a', '🇵🇰', true),
  ('New Zealand', 'NZ', 'New Zealand', '#0f172a', '🇳🇿', true)
on conflict (name) do nothing;
