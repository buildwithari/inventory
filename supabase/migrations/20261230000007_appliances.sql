-- Which kitchen appliances the cook has, so dishes needing others aren't suggested.
alter table public.settings
  add column appliances text[] not null default '{stove,pressure cooker,mixer grinder}';
