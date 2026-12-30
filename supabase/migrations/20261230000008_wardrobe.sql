-- Wardrobe: clothing items, saved outfits and what was worn when.

create table public.clothing_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  name text not null default '',
  kind text not null default 'top' check (kind in ('top', 'bottom', 'one-piece', 'layer')),
  colour text not null default '',
  pattern text not null default '',
  seasons text[] not null default '{all}' check (seasons <@ array['summer', 'monsoon', 'winter', 'all']::text[]),
  occasions text[] not null default '{}' check (occasions <@ array['home', 'work', 'going out', 'festive']::text[]),
  style text not null default 'common' check (style in ('fem', 'masc', 'common')),
  warmth text not null default 'medium' check (warmth in ('light', 'medium', 'warm')),
  original_path text not null,         -- the photo as taken, always kept
  clean_path text,                     -- the product-style image, once made
  use_original boolean not null default false,
  status text not null default 'processing' check (status in ('processing', 'review', 'ready')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  item_ids uuid[] not null check (cardinality(item_ids) between 1 and 6),
  favourite boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.wears (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users on delete cascade,
  item_ids uuid[] not null check (cardinality(item_ids) between 1 and 6),
  worn_on date not null default current_date,
  created_at timestamptz not null default now()
);
create index wears_recent_idx on public.wears (user_id, worn_on desc);

create trigger clothing_items_touch before update on public.clothing_items
  for each row execute function public.touch_updated_at();

alter table public.clothing_items enable row level security;
alter table public.outfits enable row level security;
alter table public.wears enable row level security;
create policy "owner only" on public.clothing_items for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "owner only" on public.outfits for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "owner only" on public.wears for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.clothing_items, public.outfits, public.wears to authenticated;

-- Clothing photos: private, one folder per user.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('clothes', 'clothes', false, 8388608, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "clothes: owner reads" on storage.objects for select to authenticated
  using (bucket_id = 'clothes' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "clothes: owner uploads" on storage.objects for insert to authenticated
  with check (bucket_id = 'clothes' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "clothes: owner updates" on storage.objects for update to authenticated
  using (bucket_id = 'clothes' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "clothes: owner deletes" on storage.objects for delete to authenticated
  using (bucket_id = 'clothes' and (storage.foldername(name))[1] = (select auth.uid())::text);
