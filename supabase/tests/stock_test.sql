-- Stock function tests. Run with scripts/test-db.sh.
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

create temp table t_ids (k text primary key, v uuid);

do $$
declare
  eggs uuid; spice uuid; g uuid; short numeric; tot numeric; old_qty numeric;
begin
  insert into public.food_items (name) values ('Eggs') returning id into eggs;
  perform public.add_stock(eggs, 4, '2026-12-01', null);
  perform public.add_stock(eggs, 6, '2026-12-20', null);

  -- Oldest batch is used first.
  short := public.consume_stock(eggs, 5, 'cooked', 'aaaaaaaa-0000-0000-0000-000000000001');
  select qty into old_qty from public.batches where item_id = eggs and bought_on = '2026-12-01';
  assert short = 0 and old_qty = 0, 'oldest first';
  select sum(qty) into tot from public.batches where item_id = eggs;
  assert tot = 5, 'cook 5 of 10 leaves 5';

  -- Shortfall is reported, and undo restores, once.
  short := public.consume_stock(eggs, 20, 'used', 'aaaaaaaa-0000-0000-0000-000000000002');
  assert short = 15, 'shortfall 15';
  perform public.undo_group('aaaaaaaa-0000-0000-0000-000000000002');
  perform public.undo_group('aaaaaaaa-0000-0000-0000-000000000002');
  select sum(qty) into tot from public.batches where item_id = eggs;
  assert tot = 5, 'undo restores once';
  perform public.undo_group('aaaaaaaa-0000-0000-0000-000000000001');
  select sum(qty) into tot from public.batches where item_id = eggs;
  assert tot = 10, 'undo cook restores 10';

  -- Corrections down and up.
  perform public.set_stock(eggs, 3, null);
  select sum(qty) into tot from public.batches where item_id = eggs;
  assert tot = 3, 'set to 3';
  perform public.set_stock(eggs, 7, null);
  select sum(qty) into tot from public.batches where item_id = eggs;
  assert tot = 7, 'set to 7';

  -- Empty level item: set creates a batch with the given use-by.
  insert into public.food_items (name, measure, location) values ('Turmeric', 'level', 'shelf') returning id into spice;
  perform public.set_stock(spice, 0.5, '2027-12-01');
  assert (select use_by from public.batches where item_id = spice) = '2027-12-01', 'new batch use-by';

  insert into t_ids values ('eggs', eggs);
end $$;

-- Names are unique ignoring case.
do $$ begin
  insert into public.food_items (name) values ('eggs');
  raise exception 'duplicate name allowed';
exception when unique_violation then null;
end $$;

-- Another user sees nothing and cannot change stock.
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
do $$ begin
  assert (select count(*) from public.food_items) = 0, 'other user sees no items';
  perform public.consume_stock((select v from t_ids where k = 'eggs'), 1, 'used');
  raise exception 'other user changed stock';
exception when raise_exception then
  if sqlerrm <> 'Item not found' then raise; end if;
end $$;

select 'stock tests passed' as result;
