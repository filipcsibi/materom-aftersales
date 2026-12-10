-- Library: repair manuals and software updates. The importer uploads, every account reads.
-- Two sections, each split into subcategories created by the importer.

create type public.library_section as enum ('manuals', 'software');

create table public.library_categories (
  id uuid primary key default gen_random_uuid(),
  section public.library_section not null,
  name text not null check (length(btrim(name)) between 1 and 120),
  created_at timestamptz not null default now(),
  unique (section, name)
);

create table public.library_files (
  id uuid primary key default gen_random_uuid(),
  category_id uuid not null references public.library_categories (id) on delete restrict,
  title text not null check (length(btrim(title)) between 1 and 200),
  note text,
  -- Either an uploaded object or a link to a file hosted elsewhere (e.g. a shared drive).
  storage_path text unique,
  external_url text check (external_url ~ '^https://'),
  file_name text,
  mime_type text,
  size_bytes bigint,
  uploaded_by uuid default auth.uid() references public.profiles (id) on delete set null,
  created_at timestamptz not null default now(),
  constraint library_files_one_source check ((storage_path is null) <> (external_url is null))
);

create index library_files_category_id_idx on public.library_files (category_id);
create index library_files_uploaded_by_idx on public.library_files (uploaded_by);

grant select, insert, update, delete on public.library_categories, public.library_files to authenticated;
grant all on public.library_categories, public.library_files to service_role;

alter table public.library_categories enable row level security;
alter table public.library_files enable row level security;

create policy "library categories: everyone reads"
on public.library_categories for select to authenticated
using (true);

create policy "library categories: importer writes"
on public.library_categories for all to authenticated
using ((select private.is_importer()))
with check ((select private.is_importer()));

create policy "library files: everyone reads"
on public.library_files for select to authenticated
using (true);

create policy "library files: importer writes"
on public.library_files for all to authenticated
using ((select private.is_importer()))
with check ((select private.is_importer()));

-- Storage: private bucket, objects live under "<section>/<category id>/...".
-- 50 MB per file (the plan's limit); larger files are stored as links.
insert into storage.buckets (id, name, public, file_size_limit)
values ('library', 'library', false, 52428800)
on conflict (id) do nothing;

create policy "library objects: everyone reads"
on storage.objects for select to authenticated
using (bucket_id = 'library');

create policy "library objects: importer uploads"
on storage.objects for insert to authenticated
with check (bucket_id = 'library' and (select private.is_importer()));

create policy "library objects: importer deletes"
on storage.objects for delete to authenticated
using (bucket_id = 'library' and (select private.is_importer()));
