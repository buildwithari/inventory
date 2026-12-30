-- One row per AI request, for the count in Settings and the daily image cap.
create table public.ai_calls (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  kind text not null,           -- e.g. parse_haul
  model text not null,
  is_image boolean not null default false,
  ok boolean not null,
  created_at timestamptz not null default now()
);
create index ai_calls_recent_idx on public.ai_calls (user_id, created_at desc);

alter table public.ai_calls enable row level security;
create policy "owner only" on public.ai_calls for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert on public.ai_calls to authenticated;
