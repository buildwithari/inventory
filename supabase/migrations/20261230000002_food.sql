-- Food inventory: items, dated batches, and a log of every stock change.

create table public.food_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (length(trim(name)) > 0),
  aliases text[] not null default '{}',
  -- count: numbers like 6 pieces or 0.5 packet. level: Full / Half / Low (stored as 1 / 0.5 / 0.25).
  measure text not null default 'count' check (measure in ('count', 'level')),
  unit text not null default 'pieces',
  location text not null default 'fridge' check (location in ('fridge', 'freezer', 'shelf')),
  min_qty numeric check (min_qty >= 0),
  always_have boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index food_items_name_key on public.food_items (user_id, lower(name));

create table public.batches (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  item_id uuid not null references public.food_items on delete cascade,
  qty numeric not null default 0 check (qty >= 0),
  bought_on date not null default current_date,
  use_by date,
  opened_on date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index batches_item_idx on public.batches (item_id);

-- Every change to stock. Undo reverses one group. Summaries read from here.
create table public.inventory_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  item_id uuid not null references public.food_items on delete cascade,
  batch_id uuid references public.batches on delete set null,
  kind text not null check (kind in ('bought', 'cooked', 'used', 'wasted', 'corrected')),
  delta numeric not null,
  group_id uuid not null,
  created_at timestamptz not null default now(),
  undone_at timestamptz
);
create index inventory_events_group_idx on public.inventory_events (group_id);
create index inventory_events_recent_idx on public.inventory_events (user_id, created_at desc);

create trigger food_items_touch before update on public.food_items
  for each row execute function public.touch_updated_at();
create trigger batches_touch before update on public.batches
  for each row execute function public.touch_updated_at();

alter table public.food_items enable row level security;
alter table public.batches enable row level security;
alter table public.inventory_events enable row level security;

create policy "owner only" on public.food_items for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "owner only" on public.batches for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "owner only" on public.inventory_events for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select, insert, update, delete on public.food_items, public.batches to authenticated;
grant select, insert, update on public.inventory_events to authenticated;

-- Stock changes go through these functions so they are atomic and use relative
-- updates (qty = qty + x). Two devices changing stock at once never overwrite each other.
-- They run as the caller, so RLS still applies.

-- Add a new batch. Returns the event group id (for Undo).
create function public.add_stock(
  p_item uuid, p_qty numeric, p_bought_on date, p_use_by date,
  p_kind text default 'bought', p_group uuid default gen_random_uuid()
) returns uuid language plpgsql set search_path = '' as $$
declare
  v_batch uuid;
begin
  if p_qty is null or p_qty <= 0 then raise exception 'Quantity must be more than zero'; end if;
  perform 1 from public.food_items where id = p_item;
  if not found then raise exception 'Item not found'; end if;

  insert into public.batches (item_id, qty, bought_on, use_by)
    values (p_item, p_qty, coalesce(p_bought_on, current_date), p_use_by)
    returning id into v_batch;
  insert into public.inventory_events (item_id, batch_id, kind, delta, group_id)
    values (p_item, v_batch, p_kind, p_qty, p_group);
  return p_group;
end $$;

-- Take stock away, oldest batch first. Returns how much could not be taken (0 if all).
create function public.consume_stock(
  p_item uuid, p_qty numeric, p_kind text, p_group uuid default gen_random_uuid()
) returns numeric language plpgsql set search_path = '' as $$
declare
  r record;
  v_left numeric := p_qty;
  v_take numeric;
begin
  if p_qty is null or p_qty <= 0 then raise exception 'Quantity must be more than zero'; end if;
  if p_kind not in ('cooked', 'used', 'wasted', 'corrected') then raise exception 'Bad kind %', p_kind; end if;
  perform 1 from public.food_items where id = p_item;
  if not found then raise exception 'Item not found'; end if;

  for r in
    select id, qty from public.batches
    where item_id = p_item and qty > 0
    order by bought_on, created_at
    for update
  loop
    exit when v_left <= 0;
    v_take := least(r.qty, v_left);
    update public.batches set qty = qty - v_take where id = r.id;
    insert into public.inventory_events (item_id, batch_id, kind, delta, group_id)
      values (p_item, r.id, p_kind, -v_take, p_group);
    v_left := v_left - v_take;
  end loop;
  return greatest(v_left, 0);
end $$;

-- Correct the total to a new amount. Lowers oldest first; raises the newest batch,
-- or makes a new batch (with p_use_by) if there is none. Returns the group id.
create function public.set_stock(
  p_item uuid, p_total numeric, p_use_by date, p_group uuid default gen_random_uuid()
) returns uuid language plpgsql set search_path = '' as $$
declare
  v_current numeric;
  v_diff numeric;
  v_batch uuid;
begin
  if p_total is null or p_total < 0 then raise exception 'Amount cannot be negative'; end if;
  perform 1 from public.food_items where id = p_item for update;
  if not found then raise exception 'Item not found'; end if;

  select coalesce(sum(qty), 0) into v_current from public.batches where item_id = p_item;
  v_diff := p_total - v_current;

  if v_diff < 0 then
    perform public.consume_stock(p_item, -v_diff, 'corrected', p_group);
  elsif v_diff > 0 then
    select id into v_batch from public.batches
      where item_id = p_item and qty > 0
      order by bought_on desc, created_at desc limit 1;
    if v_batch is null then
      perform public.add_stock(p_item, v_diff, current_date, p_use_by, 'corrected', p_group);
    else
      update public.batches set qty = qty + v_diff where id = v_batch;
      insert into public.inventory_events (item_id, batch_id, kind, delta, group_id)
        values (p_item, v_batch, 'corrected', v_diff, p_group);
    end if;
  end if;
  return p_group;
end $$;

-- Reverse every change in a group that is not already undone.
create function public.undo_group(p_group uuid)
returns void language plpgsql set search_path = '' as $$
declare
  r record;
begin
  for r in
    select id, batch_id, delta from public.inventory_events
    where group_id = p_group and undone_at is null
    for update
  loop
    if r.batch_id is not null then
      update public.batches set qty = greatest(qty - r.delta, 0) where id = r.batch_id;
    end if;
    update public.inventory_events set undone_at = now() where id = r.id;
  end loop;
end $$;

revoke execute on function public.add_stock, public.consume_stock, public.set_stock, public.undo_group from public, anon;
grant execute on function public.add_stock, public.consume_stock, public.set_stock, public.undo_group to authenticated;
