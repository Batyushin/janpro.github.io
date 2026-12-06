-- Список допущенных GitHub-логинов
create table if not exists public.allowed_users (
  login     text primary key,
  added_at  timestamptz not null default now()
);

alter table public.allowed_users enable row level security;

insert into public.allowed_users (login) values
  ('batyushin'), ('janpro59')
on conflict (login) do nothing;

-- Текущий github-логин из токена Supabase
create or replace function public.current_github_login()
returns text
language sql
stable
as $$
  select lower(coalesce(
    auth.jwt() -> 'user_metadata' ->> 'user_name',
    auth.jwt() -> 'user_metadata' ->> 'preferred_username'
  ));
$$;

-- Политики для вошедших пользователей (пока добавляются к существующим — страница не ломается)
drop policy if exists pipeline_select_auth on public.pipeline;
drop policy if exists pipeline_insert_auth on public.pipeline;
drop policy if exists pipeline_update_auth on public.pipeline;
drop policy if exists allowed_select on public.allowed_users;

create policy allowed_select on public.allowed_users
  for select to authenticated using (true);

create policy pipeline_select_auth on public.pipeline
  for select to authenticated
  using (exists (
    select 1 from public.allowed_users a
    where a.login = public.current_github_login()
  ));

create policy pipeline_insert_auth on public.pipeline
  for insert to authenticated
  with check (exists (
    select 1 from public.allowed_users a
    where a.login = public.current_github_login()
  ));

create policy pipeline_update_auth on public.pipeline
  for update to authenticated
  using (exists (
    select 1 from public.allowed_users a
    where a.login = public.current_github_login()
  ))
  with check (exists (
    select 1 from public.allowed_users a
    where a.login = public.current_github_login()
  ));

grant select on public.allowed_users to authenticated;
