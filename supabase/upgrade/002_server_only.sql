-- Upgrade only the original eight-table KALLASHINIKOV installation.
-- Keep all eleven policies, including those on the shared storage catalog.
begin;
set local lock_timeout = '3s';
set local statement_timeout = '20s';

lock table public.ksh_portfolio_admin_users in access exclusive mode;
do $guard$
begin
  if exists (select 1 from public.ksh_portfolio_admin_users)
    or (select array_agg(attname::text order by attnum) from pg_attribute
        where attrelid='public.ksh_portfolio_admin_users'::regclass and attnum>0 and not attisdropped)
        is distinct from array['user_id','role','is_active','created_at']
    or exists (select 1 from pg_constraint where confrelid='public.ksh_portfolio_admin_users'::regclass)
    or exists (select 1 from pg_trigger where tgrelid='public.ksh_portfolio_admin_users'::regclass and not tgisinternal)
    or exists (select 1 from pg_policies where schemaname='public' and tablename='ksh_portfolio_admin_users')
    or exists (select 1 from pg_proc where prosrc ilike '%ksh_portfolio_admin_users%'
         and oid <> 'public.ksh_portfolio_is_admin()'::regprocedure)
    or (select count(*) from pg_policies where starts_with(policyname,'ksh_portfolio_'))<>11
    then raise exception 'Unexpected installation or dependencies'; end if;
end $guard$;

create or replace function public.ksh_portfolio_is_admin() returns boolean
language sql stable security invoker set search_path = '' as $$
  select current_user = 'service_role'
$$;

alter function public.ksh_portfolio_save(jsonb,jsonb,jsonb) security invoker;
revoke execute on function public.ksh_portfolio_save(jsonb,jsonb,jsonb) from public, anon, authenticated;
grant select, insert, update, delete on
  public.ksh_portfolio_site_settings, public.ksh_portfolio_about,
  public.ksh_portfolio_projects, public.ksh_portfolio_media,
  public.ksh_portfolio_navigation, public.ksh_portfolio_gallery,
  public.ksh_portfolio_contacts to service_role;
grant execute on function public.ksh_portfolio_is_admin(),
  public.ksh_portfolio_referenced(text),
  public.ksh_portfolio_snapshot(),
  public.ksh_portfolio_save(jsonb,jsonb,jsonb) to service_role;

-- Only the confirmed empty table. RESTRICT prevents dropping external dependencies.
drop table public.ksh_portfolio_admin_users restrict;

update public.ksh_portfolio_site_settings
set theme_settings=theme_settings || '{"bg":"#030305","primary":"#FCEE09","pink":"#FF0099","cyan":"#00FFFF","text":"#FFFFFF"}'::jsonb,
    hero_settings=case when hero_settings->>'desktop'='/seoul.webp'
        then jsonb_set(hero_settings,'{desktop}','"/neon-city.webp"') else hero_settings end,
    updated_at=now(),revision=revision+1
where id=1 and revision=1 and theme_settings->>'pink'='#ff0084';

commit;
