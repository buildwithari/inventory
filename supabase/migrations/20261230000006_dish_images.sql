-- Dish photos live in a private storage bucket, one folder per user: <user id>/<file>.
-- recipes.image_path points at the file; image_credit holds a stock photo's credit line.
alter table public.recipes add column image_credit text;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('dish-images', 'dish-images', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "dish images: owner reads" on storage.objects for select to authenticated
  using (bucket_id = 'dish-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "dish images: owner uploads" on storage.objects for insert to authenticated
  with check (bucket_id = 'dish-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "dish images: owner updates" on storage.objects for update to authenticated
  using (bucket_id = 'dish-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "dish images: owner deletes" on storage.objects for delete to authenticated
  using (bucket_id = 'dish-images' and (storage.foldername(name))[1] = (select auth.uid())::text);
