with obj(n) as (
select 'rel:'||c.relname||':'||c.relrowsecurity::text from pg_class c join pg_namespace s on s.oid=c.relnamespace where s.nspname in ('public','storage','auth')
union all select 'att:'||table_name||':'||column_name||':'||data_type from information_schema.columns where table_schema in ('public','storage','auth')
union all select 'proc:'||p.proname||':'||md5(p.prosrc) from pg_proc p join pg_namespace s on s.oid=p.pronamespace where s.nspname='public'
union all select 'trigger:'||tgname from pg_trigger where not tgisinternal
union all select 'constraint:'||conname from pg_constraint
union all select 'policy:'||policyname||':'||md5(coalesce(qual,'')||coalesce(with_check,'')) from pg_policies where schemaname in ('public','storage','auth'))
select (select count(*) from obj where n like '%ksh_portfolio_%') as conflicts,
(select count(*) from storage.buckets where id in ('ksh-portfolio-public','ksh-portfolio-private') or name in ('ksh-portfolio-public','ksh-portfolio-private')) as buckets,
(select count(*) from pg_policies where schemaname='storage' and tablename='objects' and not starts_with(policyname,'ksh_portfolio_')) as storage_policies,
md5(string_agg(n,',' order by n) filter (where n not like '%ksh_portfolio_%')) as baseline from obj;
