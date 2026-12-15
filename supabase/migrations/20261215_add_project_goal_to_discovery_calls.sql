alter table public.discovery_calls
  add column if not exists project_goal text;
