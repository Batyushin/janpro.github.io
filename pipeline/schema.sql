create table if not exists public.pipeline (
  id         text primary key,
  data       jsonb not null default '{}'::jsonb,
  rev        bigint not null default 1,
  updated_at timestamptz not null default now()
);

alter table public.pipeline enable row level security;

drop policy if exists pipeline_select on public.pipeline;
drop policy if exists pipeline_insert on public.pipeline;
drop policy if exists pipeline_update on public.pipeline;

create policy pipeline_select on public.pipeline
  for select to anon, authenticated using (true);
create policy pipeline_insert on public.pipeline
  for insert to anon, authenticated with check (true);
create policy pipeline_update on public.pipeline
  for update to anon, authenticated using (true) with check (true);

alter table public.pipeline replica identity full;

do $$
begin
  alter publication supabase_realtime add table public.pipeline;
exception when duplicate_object then null;
end $$;

-- Права на уровне таблицы для анонимного клиента (RLS ограничивает построчно)
grant select, insert, update on public.pipeline to anon, authenticated;
revoke truncate, trigger, references on public.pipeline from anon, authenticated;
