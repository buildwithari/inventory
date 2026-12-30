-- Shopping list table tests. Run with scripts/test-db.sh.
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';

do $$
declare n integer;
begin
  insert into public.shopping_items (name, qty, unit) values ('Soap', 1, 'pieces');
  insert into public.shopping_items (name, auto_key, reason) values ('Eggs', 'item:eggs', 'below your minimum');

  -- The same automatic need can't be added twice.
  begin
    insert into public.shopping_items (name, auto_key) values ('Eggs', 'item:eggs');
    raise exception 'duplicate auto row allowed';
  exception when unique_violation then null;
  end;

  -- Manual rows have no key, so any number are fine.
  insert into public.shopping_items (name) values ('Soap');
  select count(*) into n from public.shopping_items;
  assert n = 3, 'three rows';
end $$;

-- Another user sees none of them.
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
do $$ begin
  assert (select count(*) from public.shopping_items) = 0, 'rows are private';
end $$;

reset role;
select 'shopping tests passed';

-- The upsert the app uses to add automatic needs skips ones already there.
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
do $$ begin
  insert into public.shopping_items (name, auto_key) values ('Eggs', 'item:eggs'), ('Milk', 'item:milk')
    on conflict (user_id, auto_key) do nothing;
  assert (select count(*) from public.shopping_items where auto_key is not null) = 2, 'upsert skips duplicates';
end $$;
reset role;
select 'shopping upsert passed';
