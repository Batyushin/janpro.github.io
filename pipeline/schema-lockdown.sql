-- Закрываем доступ для анонимных клиентов.
-- Выполнять ТОЛЬКО после того, как GitHub-провайдер включён и вход проверен.
drop policy if exists pipeline_select on public.pipeline;
drop policy if exists pipeline_insert on public.pipeline;
drop policy if exists pipeline_update on public.pipeline;

revoke select, insert, update on public.pipeline from anon;
revoke select on public.allowed_users from anon;

-- Проверка: у anon не должно остаться прав на таблицу
select grantee, privilege_type
from information_schema.role_table_grants
where table_name = 'pipeline' and grantee in ('anon','authenticated')
order by grantee, privilege_type;
