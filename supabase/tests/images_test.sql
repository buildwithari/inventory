-- Dish image storage policy tests. Run with scripts/test-db.sh.
set role authenticated;
set request.jwt.claim.sub = '11111111-1111-1111-1111-111111111111';
do $$ begin
  insert into storage.objects (bucket_id, name) values ('dish-images', '11111111-1111-1111-1111-111111111111/dal.jpg');
  begin
    insert into storage.objects (bucket_id, name) values ('dish-images', '22222222-2222-2222-2222-222222222222/sneaky.jpg');
    raise exception 'upload into another user''s folder allowed';
  exception when insufficient_privilege then null;
  end;
end $$;
set request.jwt.claim.sub = '22222222-2222-2222-2222-222222222222';
do $$ begin
  assert (select count(*) from storage.objects) = 0, 'other users cannot see the photo';
end $$;
reset role;
select 'image tests passed';
