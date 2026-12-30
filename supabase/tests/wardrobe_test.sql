-- Wardrobe table tests. Run with scripts/test-db.sh.
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
do $$
declare k uuid;
begin
  insert into public.clothing_items (name, kind, style, original_path) values ('Blue kurta', 'top', 'fem', 'u/kurta.jpg') returning id into k;
  begin
    insert into public.clothing_items (name, style, original_path) values ('Odd', 'unisex', 'u/x.jpg');
    raise exception 'bad style allowed';
  exception when check_violation then null;
  end;
  begin
    insert into public.clothing_items (name, occasions, original_path) values ('Odd', '{gym}', 'u/x.jpg');
    raise exception 'bad occasion allowed';
  exception when check_violation then null;
  end;
  insert into public.wears (item_ids) values (array[k]);
  insert into public.outfits (item_ids) values (array[k]);
  insert into storage.objects (bucket_id, name) values ('clothes', '11111111-1111-1111-1111-111111111111/kurta.jpg');
end $$;
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
do $$ begin
  assert (select count(*) from public.clothing_items) = 0, 'clothes are private';
  assert (select count(*) from public.wears) = 0, 'wears are private';
  assert (select count(*) from storage.objects where bucket_id = 'clothes') = 0, 'photos are private';
end $$;
reset role;
select 'wardrobe tests passed';
