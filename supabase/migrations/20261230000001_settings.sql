-- Shared helper: keep updated_at current. Used for "changed on another device" checks.
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

-- One row per user: food profile and app settings.
create table public.settings (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  never_foods text[] not null default '{beef,pork}',
  dislikes text[] not null default '{salads}',
  cuisines text[] not null default '{Indian}',
  outfit_mode text not null default 'fem' check (outfit_mode in ('fem', 'masc')),
  city text,
  reminder_time time not null default '20:00',
  reminder_enabled boolean not null default true,
  daily_image_cap integer not null default 20 check (daily_image_cap >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger settings_touch before update on public.settings
  for each row execute function public.touch_updated_at();

alter table public.settings enable row level security;

create policy "owner only" on public.settings
  for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

grant select, insert, update, delete on public.settings to authenticated;
