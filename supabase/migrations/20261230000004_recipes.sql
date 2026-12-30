-- Recipes, their ingredients, and a log of each time something was cooked.

-- updated_at now uses the real clock, so two saves in one transaction still differ.
create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = clock_timestamp();
  return new;
end $$;

create table public.recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null check (length(trim(name)) > 0),
  cuisine text not null default 'Indian',
  meal_types text[] not null default '{}'
    check (meal_types <@ array['breakfast', 'lunch', 'dinner', 'snack']::text[]),
  minutes integer check (minutes > 0),
  base_servings numeric not null default 2 check (base_servings > 0),
  steps text[] not null default '{}',
  needs_soaking boolean not null default false,
  image_path text,
  parent_id uuid references public.recipes on delete set null, -- "my version" of another recipe
  is_new boolean not null default false,                     -- an AI idea not yet cooked
  last_cooked_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.recipe_ingredients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  recipe_id uuid not null references public.recipes on delete cascade,
  position integer not null default 0,
  name text not null check (length(trim(name)) > 0),
  qty_per_serving numeric check (qty_per_serving > 0), -- null means "to taste"
  unit text not null default 'pieces',
  optional boolean not null default false,
  created_at timestamptz not null default now()
);
create index recipe_ingredients_recipe_idx on public.recipe_ingredients (recipe_id, position);

create table public.cook_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  recipe_id uuid references public.recipes on delete set null,
  recipe_name text not null,
  servings numeric not null check (servings > 0),
  group_id uuid not null, -- the inventory_events group, for Undo
  cooked_at timestamptz not null default now(),
  undone_at timestamptz
);
create index cook_sessions_recipe_idx on public.cook_sessions (recipe_id, cooked_at desc);

create trigger recipes_touch before update on public.recipes
  for each row execute function public.touch_updated_at();

alter table public.recipes enable row level security;
alter table public.recipe_ingredients enable row level security;
alter table public.cook_sessions enable row level security;

create policy "owner only" on public.recipes for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "owner only" on public.recipe_ingredients for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "owner only" on public.cook_sessions for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

grant select, insert, update, delete on public.recipes, public.recipe_ingredients to authenticated;
grant select, insert, update on public.cook_sessions to authenticated;

-- Save a recipe and its ingredients in one go. p_id null creates one.
-- p_seen is the updated_at the editor started from; if the recipe changed since
-- (say, on another device), nothing is saved and it raises 'changed_elsewhere'.
create function public.save_recipe(p_id uuid, p_recipe jsonb, p_ingredients jsonb, p_seen timestamptz default null)
returns uuid language plpgsql set search_path = '' as $$
declare
  v_id uuid := p_id;
  v_ing jsonb;
  v_pos integer := 0;
begin
  if v_id is null then
    insert into public.recipes (name, cuisine, meal_types, minutes, base_servings, steps, needs_soaking, parent_id, is_new, image_path)
    values (
      p_recipe->>'name',
      coalesce(nullif(p_recipe->>'cuisine', ''), 'Indian'),
      array(select jsonb_array_elements_text(coalesce(p_recipe->'meal_types', '[]'))),
      nullif(p_recipe->>'minutes', '')::integer,
      coalesce(nullif(p_recipe->>'base_servings', '')::numeric, 2),
      array(select jsonb_array_elements_text(coalesce(p_recipe->'steps', '[]'))),
      coalesce((p_recipe->>'needs_soaking')::boolean, false),
      nullif(p_recipe->>'parent_id', '')::uuid,
      coalesce((p_recipe->>'is_new')::boolean, false),
      nullif(p_recipe->>'image_path', '')
    )
    returning id into v_id;
  else
    update public.recipes set
      name = p_recipe->>'name',
      cuisine = coalesce(nullif(p_recipe->>'cuisine', ''), 'Indian'),
      meal_types = array(select jsonb_array_elements_text(coalesce(p_recipe->'meal_types', '[]'))),
      minutes = nullif(p_recipe->>'minutes', '')::integer,
      base_servings = coalesce(nullif(p_recipe->>'base_servings', '')::numeric, 2),
      steps = array(select jsonb_array_elements_text(coalesce(p_recipe->'steps', '[]'))),
      needs_soaking = coalesce((p_recipe->>'needs_soaking')::boolean, false)
    where id = v_id and (p_seen is null or updated_at = p_seen);
    if not found then raise exception 'changed_elsewhere'; end if;
    delete from public.recipe_ingredients where recipe_id = v_id;
  end if;

  for v_ing in select * from jsonb_array_elements(coalesce(p_ingredients, '[]')) loop
    insert into public.recipe_ingredients (recipe_id, position, name, qty_per_serving, unit, optional)
    values (
      v_id, v_pos, v_ing->>'name',
      nullif(v_ing->>'qty_per_serving', '')::numeric,
      coalesce(nullif(v_ing->>'unit', ''), 'pieces'),
      coalesce((v_ing->>'optional')::boolean, false)
    );
    v_pos := v_pos + 1;
  end loop;
  return v_id;
end $$;

-- Cooked it: take each line's amount from stock (oldest batch first) as one Undo group.
-- p_lines: [{ "item_id": uuid, "qty": number }] in each item's own unit. Returns the cook session id.
create function public.cook_recipe(p_recipe uuid, p_servings numeric, p_lines jsonb)
returns uuid language plpgsql set search_path = '' as $$
declare
  v_group uuid := gen_random_uuid();
  v_name text;
  v_session uuid;
  v_line jsonb;
begin
  if p_servings is null or p_servings <= 0 then raise exception 'Servings must be more than zero'; end if;
  select name into v_name from public.recipes where id = p_recipe;
  if not found then raise exception 'Recipe not found'; end if;

  for v_line in select * from jsonb_array_elements(coalesce(p_lines, '[]')) loop
    if coalesce((v_line->>'qty')::numeric, 0) > 0 then
      perform public.consume_stock((v_line->>'item_id')::uuid, (v_line->>'qty')::numeric, 'cooked', v_group);
    end if;
  end loop;

  insert into public.cook_sessions (recipe_id, recipe_name, servings, group_id)
    values (p_recipe, v_name, p_servings, v_group)
    returning id into v_session;
  update public.recipes set last_cooked_at = now(), is_new = false where id = p_recipe;
  return v_session;
end $$;

-- Undo a cook: put the stock back and forget the session.
create function public.undo_cook(p_session uuid)
returns void language plpgsql set search_path = '' as $$
declare
  v_group uuid;
  v_recipe uuid;
  v_undone timestamptz;
begin
  select group_id, recipe_id, undone_at into v_group, v_recipe, v_undone
    from public.cook_sessions where id = p_session for update;
  if not found then raise exception 'Cook not found'; end if;
  if v_undone is not null then return; end if;

  perform public.undo_group(v_group);
  update public.cook_sessions set undone_at = now() where id = p_session;
  update public.recipes set last_cooked_at = (
    select max(cooked_at) from public.cook_sessions where recipe_id = v_recipe and undone_at is null
  ) where id = v_recipe;
end $$;

revoke execute on function public.save_recipe, public.cook_recipe, public.undo_cook from public, anon;
grant execute on function public.save_recipe, public.cook_recipe, public.undo_cook to authenticated;
