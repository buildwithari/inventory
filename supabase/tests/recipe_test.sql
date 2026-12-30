-- Recipe and cooking function tests. Run with scripts/test-db.sh.
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

create temp table t_ids (k text primary key, v uuid);

do $$
declare
  rice uuid; tomato uuid; r uuid; seen timestamptz; s uuid; tot numeric; n integer;
begin
  insert into public.food_items (name, unit) values ('Rice', 'cups') returning id into rice;
  insert into public.food_items (name, unit) values ('Tomato', 'pieces') returning id into tomato;
  perform public.add_stock(rice, 10, '2026-12-01', null);
  perform public.add_stock(tomato, 5, '2026-12-01', null);

  -- Save a new recipe with ingredients.
  r := public.save_recipe(null,
    '{"name": "Tomato rice", "meal_types": ["lunch", "dinner"], "minutes": 25, "base_servings": 2, "steps": ["Cook rice", "Add tomato"]}',
    '[{"name": "Rice", "qty_per_serving": 0.5, "unit": "cups"},
      {"name": "Tomato", "qty_per_serving": 1, "unit": "pieces"},
      {"name": "Salt", "qty_per_serving": "", "unit": "pinch"},
      {"name": "Coriander", "qty_per_serving": 0.1, "unit": "bunches", "optional": true}]');
  select count(*) into n from public.recipe_ingredients where recipe_id = r;
  assert n = 4, 'four ingredients saved';
  assert (select qty_per_serving from public.recipe_ingredients where recipe_id = r and name = 'Salt') is null, 'to taste is null';
  assert (select optional from public.recipe_ingredients where recipe_id = r and name = 'Coriander'), 'optional kept';
  assert (select steps from public.recipes where id = r) = array['Cook rice', 'Add tomato'], 'steps kept';

  -- Update from the latest version works and replaces ingredients.
  select updated_at into seen from public.recipes where id = r;
  perform public.save_recipe(r, '{"name": "Tomato rice", "base_servings": 2}', '[{"name": "Rice", "qty_per_serving": 0.5, "unit": "cups"}, {"name": "Tomato", "qty_per_serving": 1}]', seen);
  select count(*) into n from public.recipe_ingredients where recipe_id = r;
  assert n = 2, 'ingredients replaced';

  -- Update from a stale version is refused and changes nothing.
  begin
    perform public.save_recipe(r, '{"name": "Overwritten"}', '[]', seen);
    raise exception 'stale save allowed';
  exception when raise_exception then
    if sqlerrm <> 'changed_elsewhere' then raise; end if;
  end;
  assert (select name from public.recipes where id = r) = 'Tomato rice', 'stale save changed nothing';

  -- Cook for 2: 1 cup rice and 2 tomatoes, with an inline change to 1 large tomato.
  s := public.cook_recipe(r, 2, format('[{"item_id": "%s", "qty": 1}, {"item_id": "%s", "qty": 1}]', rice, tomato)::jsonb);
  select sum(qty) into tot from public.batches where item_id = rice;
  assert tot = 9, 'rice deducted';
  select sum(qty) into tot from public.batches where item_id = tomato;
  assert tot = 4, 'tomato deducted';
  assert (select qty_per_serving from public.recipe_ingredients where recipe_id = r and name = 'Tomato') = 1, 'inline change left recipe alone';
  assert (select last_cooked_at from public.recipes where id = r) is not null, 'last cooked set';

  -- Undo restores, once.
  perform public.undo_cook(s);
  perform public.undo_cook(s);
  select sum(qty) into tot from public.batches where item_id = rice;
  assert tot = 10, 'undo restores rice once';
  select sum(qty) into tot from public.batches where item_id = tomato;
  assert tot = 5, 'undo restores tomato once';
  assert (select last_cooked_at from public.recipes where id = r) is null, 'last cooked cleared';

  -- Lines with zero are skipped ingredients.
  s := public.cook_recipe(r, 1, format('[{"item_id": "%s", "qty": 0}]', rice)::jsonb);
  select sum(qty) into tot from public.batches where item_id = rice;
  assert tot = 10, 'skipped ingredient not deducted';

  insert into t_ids values ('recipe', r), ('rice', rice);
end $$;

-- Meal types are limited to the four kinds.
do $$ begin
  perform public.save_recipe(null, '{"name": "Bad", "meal_types": ["brunch"]}', '[]');
  raise exception 'bad meal type allowed';
exception when check_violation then null;
end $$;

-- Another user cannot see or cook these recipes.
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
do $$ begin
  assert (select count(*) from public.recipes) = 0, 'other user sees no recipes';
  perform public.cook_recipe((select v from t_ids where k = 'recipe'), 1, '[]');
  raise exception 'other user cooked';
exception when raise_exception then
  if sqlerrm <> 'Recipe not found' then raise; end if;
end $$;

select 'recipe tests passed' as result;
