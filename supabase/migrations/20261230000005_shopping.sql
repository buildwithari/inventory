-- The shopping list. Manual entries stay until bought or deleted. Automatic entries
-- (auto_key set) are added when stock runs low and removed when the need goes away;
-- a dismissed one stays hidden until then, so it doesn't keep coming back.
create table public.shopping_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (length(trim(name)) > 0),
  qty numeric check (qty > 0),               -- null: no amount given
  unit text,
  item_id uuid references public.food_items on delete set null,
  auto_key text,                             -- why it was added automatically, e.g. 'item:<id>'
  reason text,                               -- shown on the list: "below your minimum"
  checked boolean not null default false,
  dismissed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, auto_key) -- manual rows have a null key, and nulls never clash
);

create trigger shopping_items_touch before update on public.shopping_items
  for each row execute function public.touch_updated_at();

alter table public.shopping_items enable row level security;
create policy "owner only" on public.shopping_items for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.shopping_items to authenticated;
