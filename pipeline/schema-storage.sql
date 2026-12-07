-- Хранилище для фото-вложений
insert into storage.buckets (id, name, public)
values ('pipeline-files', 'pipeline-files', false)
on conflict (id) do nothing;

drop policy if exists "pipeline files read"   on storage.objects;
drop policy if exists "pipeline files write"  on storage.objects;
drop policy if exists "pipeline files delete" on storage.objects;

create policy "pipeline files read" on storage.objects
  for select to authenticated using (bucket_id = 'pipeline-files');

create policy "pipeline files write" on storage.objects
  for insert to authenticated with check (bucket_id = 'pipeline-files');

create policy "pipeline files delete" on storage.objects
  for delete to authenticated using (bucket_id = 'pipeline-files');
