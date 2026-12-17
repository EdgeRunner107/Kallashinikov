-- One-time, atomic install. Never replay over existing objects.
begin;
set local lock_timeout = '3s';
set local statement_timeout = '25s';

create table public.ksh_portfolio_admin_users (
  user_id uuid primary key,
  role text not null default 'admin' check (role='admin'),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.ksh_portfolio_admin_users enable row level security;
revoke all on public.ksh_portfolio_admin_users from public, anon, authenticated;

create function public.ksh_portfolio_is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.ksh_portfolio_admin_users
    where user_id=(select auth.uid()) and is_active and role='admin')
$$;
revoke all on function public.ksh_portfolio_is_admin() from public, anon, authenticated;
grant execute on function public.ksh_portfolio_is_admin() to anon, authenticated;

create table public.ksh_portfolio_site_settings (
  id integer primary key default 1 check (id=1),
  site_name text not null default '',
  logo_text text not null default '',
  logo_path text not null default '',
  favicon_path text not null default '',
  site_description text not null default '',
  seo_title text not null default '',
  seo_description text not null default '',
  og_image_path text not null default '',
  footer_text text not null default '',
  copyright text not null default '',
  theme_settings jsonb not null,
  hero_settings jsonb not null,

  revision bigint not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.ksh_portfolio_site_settings enable row level security;
revoke all on public.ksh_portfolio_site_settings from public, anon, authenticated;
grant select on public.ksh_portfolio_site_settings to anon, authenticated;
create policy ksh_portfolio_site_settings_read on public.ksh_portfolio_site_settings for select to anon, authenticated
  using (true);

create table public.ksh_portfolio_about (
  id integer primary key default 1 check (id=1),
  display_name text not null default '',
  job_title text not null default '',
  profile_image_path text not null default '',
  introduction text not null default '',
  specialties jsonb not null,
  experiences jsonb not null,
  skills jsonb not null,
  tools jsonb not null,


  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.ksh_portfolio_about enable row level security;
revoke all on public.ksh_portfolio_about from public, anon, authenticated;
grant select on public.ksh_portfolio_about to anon, authenticated;
create policy ksh_portfolio_about_read on public.ksh_portfolio_about for select to anon, authenticated
  using (true);

create table public.ksh_portfolio_projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  slug text not null,
  short_description text not null default '',
  description text not null default '',
  purpose text not null default '',
  features jsonb not null,
  development_period text not null default '',
  role text not null default '',
  technologies text[] not null,
  process text not null default '',
  cover_path text not null default '',
  external_url text not null default '',
  github_url text not null default '',
  layout_type text not null,
  status text not null,
  is_featured boolean not null,
  show_detail_button boolean not null,
  sample boolean not null,
  constraint ksh_portfolio_projects_slug unique(slug) deferrable initially deferred,
  check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(trim(title)) > 0),
  check (status in ('draft','published','private')),
  check (layout_type in ('auto','1','2','3','slide')),
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.ksh_portfolio_projects enable row level security;
revoke all on public.ksh_portfolio_projects from public, anon, authenticated;
grant select on public.ksh_portfolio_projects to anon, authenticated;
create policy ksh_portfolio_projects_read on public.ksh_portfolio_projects for select to anon, authenticated
  using (status='published' or (select public.ksh_portfolio_is_admin()));
create index ksh_portfolio_projects_order on public.ksh_portfolio_projects (status, sort_order, id);

create table public.ksh_portfolio_media (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null,
  media_type text not null,
  file_path text not null default '',
  external_url text not null default '',
  youtube_id text not null default '',
  thumbnail_path text not null default '',
  title text not null,
  description text not null default '',
  alt_text text not null default '',
  aspect_ratio text not null,
  object_fit text not null,
  is_visible boolean not null,
  constraint ksh_portfolio_media_parent foreign key(project_id) references public.ksh_portfolio_projects(id),
  check (media_type in ('image','video','youtube')),
  check (object_fit in ('cover','contain')),
  check (aspect_ratio in ('16/9','4/3','1/1','3/2','21/9')),
  source_type text generated always as (case when media_type='youtube' then 'youtube' when file_path like '/files/%' then 'storage' when file_path like '/samples/%' then 'sample' else 'external' end) stored,
  storage_bucket text generated always as (case when file_path like '/files/private/%' then 'ksh-portfolio-private' end) stored,
  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.ksh_portfolio_media enable row level security;
revoke all on public.ksh_portfolio_media from public, anon, authenticated;
grant select on public.ksh_portfolio_media to anon, authenticated;
create policy ksh_portfolio_media_read on public.ksh_portfolio_media for select to anon, authenticated
  using (is_visible and exists (select 1 from public.ksh_portfolio_projects p where p.id=project_id and p.status='published') or (select public.ksh_portfolio_is_admin()));
create index ksh_portfolio_media_order on public.ksh_portfolio_media (project_id, sort_order, id);

create table public.ksh_portfolio_navigation (
  id uuid primary key default gen_random_uuid(),
  label text not null default '',
  href text not null default '',
  is_visible boolean not null,
  open_new_tab boolean not null,

  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.ksh_portfolio_navigation enable row level security;
revoke all on public.ksh_portfolio_navigation from public, anon, authenticated;
grant select on public.ksh_portfolio_navigation to anon, authenticated;
create policy ksh_portfolio_navigation_read on public.ksh_portfolio_navigation for select to anon, authenticated
  using (is_visible or (select public.ksh_portfolio_is_admin()));
create index ksh_portfolio_navigation_order on public.ksh_portfolio_navigation (sort_order, id);

create table public.ksh_portfolio_gallery (
  id uuid primary key default gen_random_uuid(),
  image_path text not null default '',
  title text not null,
  description text not null default '',
  is_visible boolean not null,

  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.ksh_portfolio_gallery enable row level security;
revoke all on public.ksh_portfolio_gallery from public, anon, authenticated;
grant select on public.ksh_portfolio_gallery to anon, authenticated;
create policy ksh_portfolio_gallery_read on public.ksh_portfolio_gallery for select to anon, authenticated
  using (is_visible or (select public.ksh_portfolio_is_admin()));
create index ksh_portfolio_gallery_order on public.ksh_portfolio_gallery (sort_order, id);

create table public.ksh_portfolio_contacts (
  id uuid primary key default gen_random_uuid(),
  type text not null default '',
  label text not null default '',
  value text not null default '',
  href text not null default '',
  is_visible boolean not null,

  sort_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.ksh_portfolio_contacts enable row level security;
revoke all on public.ksh_portfolio_contacts from public, anon, authenticated;
grant select on public.ksh_portfolio_contacts to anon, authenticated;
create policy ksh_portfolio_contacts_read on public.ksh_portfolio_contacts for select to anon, authenticated
  using (is_visible or (select public.ksh_portfolio_is_admin()));
create index ksh_portfolio_contacts_order on public.ksh_portfolio_contacts (sort_order, id);

create function public.ksh_portfolio_snapshot() returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object(
    'settings', (select to_jsonb(t) from public.ksh_portfolio_site_settings t),
    'about', (select to_jsonb(t) from public.ksh_portfolio_about t),
    'projects', (select coalesce(jsonb_agg(t order by t.sort_order, t.id),'[]'::jsonb) from public.ksh_portfolio_projects t),
    'media', (select coalesce(jsonb_agg(t order by t.sort_order, t.id),'[]'::jsonb) from public.ksh_portfolio_media t),
    'navigation', (select coalesce(jsonb_agg(t order by t.sort_order, t.id),'[]'::jsonb) from public.ksh_portfolio_navigation t),
    'gallery', (select coalesce(jsonb_agg(t order by t.sort_order, t.id),'[]'::jsonb) from public.ksh_portfolio_gallery t),
    'contacts', (select coalesce(jsonb_agg(t order by t.sort_order, t.id),'[]'::jsonb) from public.ksh_portfolio_contacts t),
    'usage', case when public.ksh_portfolio_is_admin() then
      (select coalesce(sum((metadata->>'size')::bigint),0) from storage.objects
        where bucket_id in ('ksh-portfolio-private','ksh-portfolio-public')) else 0 end
  )
$$;
revoke all on function public.ksh_portfolio_snapshot() from public, anon, authenticated;
grant execute on function public.ksh_portfolio_snapshot() to anon, authenticated;

-- The caller must supply the exact revision, deletion set and original media parents.
create function public.ksh_portfolio_save(payload jsonb, removed jsonb, parents jsonb)
returns bigint language plpgsql security definer set search_path = '' as $$
declare
  current_revision bigint;
  group_name text;
begin
  if not public.ksh_portfolio_is_admin() then raise insufficient_privilege; end if;
  select revision into strict current_revision from public.ksh_portfolio_site_settings where id=1 for update;
  if current_revision is distinct from (payload#>>'{settings,revision}')::bigint then
    raise exception 'revision_conflict';
  end if;
  foreach group_name in array array['projects','media','gallery','navigation','contacts'] loop
    if jsonb_typeof(payload->group_name) is distinct from 'array'
      or jsonb_typeof(removed->group_name) is distinct from 'array' then raise exception 'invalid_collection'; end if;
  end loop;
  if exists(select 1 from public.ksh_portfolio_media m where (parents->>m.id::text)::uuid is distinct from m.project_id)
    or exists(select 1 from jsonb_array_elements(payload->'media') m
      where not exists(select 1 from jsonb_array_elements(payload->'projects') p where p->>'id'=m->>'project_id'))
    then raise exception 'media_parent_mismatch'; end if;

  update public.ksh_portfolio_site_settings dest set
    site_name=r.site_name,
    logo_text=r.logo_text,
    logo_path=r.logo_path,
    favicon_path=r.favicon_path,
    site_description=r.site_description,
    seo_title=r.seo_title,
    seo_description=r.seo_description,
    og_image_path=r.og_image_path,
    footer_text=r.footer_text,
    copyright=r.copyright,
    theme_settings=r.theme_settings,
    hero_settings=r.hero_settings, updated_at=now(), revision=current_revision+1
    from jsonb_populate_record(null::public.ksh_portfolio_site_settings,payload->'settings') r
    where dest.id=1;

  update public.ksh_portfolio_about dest set
    display_name=r.display_name,
    job_title=r.job_title,
    profile_image_path=r.profile_image_path,
    introduction=r.introduction,
    specialties=r.specialties,
    experiences=r.experiences,
    skills=r.skills,
    tools=r.tools, updated_at=now()
    from jsonb_populate_record(null::public.ksh_portfolio_about,payload->'about') r
    where dest.id=1;

  insert into public.ksh_portfolio_projects as dest (id, title, slug, short_description, description, purpose, features, development_period, role, technologies, process, cover_path, external_url, github_url, layout_type, status, is_featured, show_detail_button, sample, sort_order)
  select r.id, r.title, r.slug, r.short_description, r.description, r.purpose, r.features, r.development_period, r.role, r.technologies, r.process, r.cover_path, r.external_url, r.github_url, r.layout_type, r.status, r.is_featured, r.show_detail_button, r.sample,
    i.pos
    from jsonb_array_elements(payload->'projects') with ordinality i(item,pos)
    cross join lateral jsonb_populate_record(null::public.ksh_portfolio_projects, i.item) r
  on conflict (id) do update set
    title=excluded.title,
    slug=excluded.slug,
    short_description=excluded.short_description,
    description=excluded.description,
    purpose=excluded.purpose,
    features=excluded.features,
    development_period=excluded.development_period,
    role=excluded.role,
    technologies=excluded.technologies,
    process=excluded.process,
    cover_path=excluded.cover_path,
    external_url=excluded.external_url,
    github_url=excluded.github_url,
    layout_type=excluded.layout_type,
    status=excluded.status,
    is_featured=excluded.is_featured,
    show_detail_button=excluded.show_detail_button,
    sample=excluded.sample,
    sort_order=excluded.sort_order, updated_at=now()
    where (to_jsonb(dest) - array['created_at','updated_at']) is distinct from (to_jsonb(excluded) - array['created_at','updated_at']);

  insert into public.ksh_portfolio_media as dest (id, project_id, media_type, file_path, external_url, youtube_id, thumbnail_path, title, description, alt_text, aspect_ratio, object_fit, is_visible, sort_order)
  select r.id, r.project_id, r.media_type, r.file_path, r.external_url, r.youtube_id, r.thumbnail_path, r.title, r.description, r.alt_text, r.aspect_ratio, r.object_fit, r.is_visible,
    row_number() over (partition by r.project_id order by i.pos)
    from jsonb_array_elements(payload->'media') with ordinality i(item,pos)
    cross join lateral jsonb_populate_record(null::public.ksh_portfolio_media, i.item) r
  on conflict (id) do update set
    project_id=excluded.project_id,
    media_type=excluded.media_type,
    file_path=excluded.file_path,
    external_url=excluded.external_url,
    youtube_id=excluded.youtube_id,
    thumbnail_path=excluded.thumbnail_path,
    title=excluded.title,
    description=excluded.description,
    alt_text=excluded.alt_text,
    aspect_ratio=excluded.aspect_ratio,
    object_fit=excluded.object_fit,
    is_visible=excluded.is_visible,
    sort_order=excluded.sort_order, updated_at=now()
    where (to_jsonb(dest) - array['created_at','updated_at']) is distinct from (to_jsonb(excluded) - array['created_at','updated_at']);

  insert into public.ksh_portfolio_navigation as dest (id, label, href, is_visible, open_new_tab, sort_order)
  select r.id, r.label, r.href, r.is_visible, r.open_new_tab,
    i.pos
    from jsonb_array_elements(payload->'navigation') with ordinality i(item,pos)
    cross join lateral jsonb_populate_record(null::public.ksh_portfolio_navigation, i.item) r
  on conflict (id) do update set
    label=excluded.label,
    href=excluded.href,
    is_visible=excluded.is_visible,
    open_new_tab=excluded.open_new_tab,
    sort_order=excluded.sort_order, updated_at=now()
    where (to_jsonb(dest) - array['created_at','updated_at']) is distinct from (to_jsonb(excluded) - array['created_at','updated_at']);

  insert into public.ksh_portfolio_gallery as dest (id, image_path, title, description, is_visible, sort_order)
  select r.id, r.image_path, r.title, r.description, r.is_visible,
    i.pos
    from jsonb_array_elements(payload->'gallery') with ordinality i(item,pos)
    cross join lateral jsonb_populate_record(null::public.ksh_portfolio_gallery, i.item) r
  on conflict (id) do update set
    image_path=excluded.image_path,
    title=excluded.title,
    description=excluded.description,
    is_visible=excluded.is_visible,
    sort_order=excluded.sort_order, updated_at=now()
    where (to_jsonb(dest) - array['created_at','updated_at']) is distinct from (to_jsonb(excluded) - array['created_at','updated_at']);

  insert into public.ksh_portfolio_contacts as dest (id, type, label, value, href, is_visible, sort_order)
  select r.id, r.type, r.label, r.value, r.href, r.is_visible,
    i.pos
    from jsonb_array_elements(payload->'contacts') with ordinality i(item,pos)
    cross join lateral jsonb_populate_record(null::public.ksh_portfolio_contacts, i.item) r
  on conflict (id) do update set
    type=excluded.type,
    label=excluded.label,
    value=excluded.value,
    href=excluded.href,
    is_visible=excluded.is_visible,
    sort_order=excluded.sort_order, updated_at=now()
    where (to_jsonb(dest) - array['created_at','updated_at']) is distinct from (to_jsonb(excluded) - array['created_at','updated_at']);

  delete from public.ksh_portfolio_contacts where (removed->'contacts') ? id::text;
  if (select count(*) from public.ksh_portfolio_contacts) <> jsonb_array_length(payload->'contacts') then raise exception 'missing_contacts'; end if;
  delete from public.ksh_portfolio_gallery where (removed->'gallery') ? id::text;
  if (select count(*) from public.ksh_portfolio_gallery) <> jsonb_array_length(payload->'gallery') then raise exception 'missing_gallery'; end if;
  delete from public.ksh_portfolio_navigation where (removed->'navigation') ? id::text;
  if (select count(*) from public.ksh_portfolio_navigation) <> jsonb_array_length(payload->'navigation') then raise exception 'missing_navigation'; end if;
  delete from public.ksh_portfolio_media where (removed->'media') ? id::text;
  if (select count(*) from public.ksh_portfolio_media) <> jsonb_array_length(payload->'media') then raise exception 'missing_media'; end if;
  delete from public.ksh_portfolio_projects where (removed->'projects') ? id::text;
  if (select count(*) from public.ksh_portfolio_projects) <> jsonb_array_length(payload->'projects') then raise exception 'missing_projects'; end if;
  return current_revision+1;
end $$;
revoke all on function public.ksh_portfolio_save(jsonb,jsonb,jsonb) from public, anon, authenticated;
grant execute on function public.ksh_portfolio_save(jsonb,jsonb,jsonb) to authenticated;

-- Invoker rights ensure all reference checks see only rows readable by this caller.
create function public.ksh_portfolio_referenced(path text) returns boolean
language sql stable security invoker set search_path = '' as $$
  select exists(select 1 from public.ksh_portfolio_projects where path=cover_path)
      or exists(select 1 from public.ksh_portfolio_media where path in (file_path,thumbnail_path))
      or exists(select 1 from public.ksh_portfolio_gallery where path=image_path)
      or exists(select 1 from public.ksh_portfolio_about where path=profile_image_path)
      or exists(select 1 from public.ksh_portfolio_site_settings
        where path in (logo_path,favicon_path,og_image_path,hero_settings->>'desktop',hero_settings->>'mobile',hero_settings->>'poster'))
$$;
revoke all on function public.ksh_portfolio_referenced(text) from public, anon, authenticated;
grant execute on function public.ksh_portfolio_referenced(text) to anon, authenticated;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values
('ksh-portfolio-public','ksh-portfolio-public',true,52428800,array['image/jpeg','image/png','image/webp','image/gif']),
('ksh-portfolio-private','ksh-portfolio-private',false,52428800,array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm']);

create policy ksh_portfolio_file_download on storage.objects for select to anon,authenticated
using (bucket_id='ksh-portfolio-private' and storage.allow_only_operation('object.get_authenticated')
  and public.ksh_portfolio_referenced('/files/private/'||name));
create policy ksh_portfolio_file_admin on storage.objects for select to authenticated
using (bucket_id in ('ksh-portfolio-private','ksh-portfolio-public') and (select public.ksh_portfolio_is_admin()));
create policy ksh_portfolio_file_insert on storage.objects for insert to authenticated
with check ((select public.ksh_portfolio_is_admin()) and
  ((bucket_id='ksh-portfolio-public' and name ~ '^(branding|icons)/[a-f0-9-]{36}\.(jpg|jpeg|png|gif|webp)$')
    or (bucket_id='ksh-portfolio-private' and name ~ '^(hero|about|gallery|projects/[a-f0-9-]{36}/(images|videos|thumbnails))/[a-f0-9-]{36}\.(jpg|jpeg|png|gif|webp|mp4|webm)$')));
create policy ksh_portfolio_file_delete on storage.objects for delete to authenticated
using ((select public.ksh_portfolio_is_admin()) and bucket_id in ('ksh-portfolio-private','ksh-portfolio-public')
  and not public.ksh_portfolio_referenced('/files/'||substr(bucket_id,15)||'/'||name));

insert into public.ksh_portfolio_site_settings (site_name, logo_text, logo_path, favicon_path, site_description, seo_title, seo_description, og_image_path, footer_text, copyright, theme_settings, hero_settings) values
  ('KALLASHINIKOV', 'KALLASHINIKOV', '', '', '웹 개발 · 자동화 · 라이브 시스템', 'KALLASHINIKOV — Web Developer', '웹 개발과 라이브 방송 자동화 시스템을 소개합니다.', '', 'AUTOMATION / LIVE SYSTEMS', '© KALLASHINIKOV', '{"bg":"#020205","pink":"#ff0084","cyan":"#00f5ff","text":"#ffffff","glow":1,"gap":16,"space":30,"animation":true,"grid":false,"scan":true,"button":"cut"}', '{"visible":true,"eyebrow":"AUTOMATION   /   LIVE SYSTEMS","top":"WEB","bottom":"DEVELOPER","primary":"PROJECTS","secondary":"CONTACT","primaryHref":"/#projects","secondaryHref":"/contact","desktop":"/seoul.webp","mobile":"","poster":"","darkness":0,"position":"center center","align":"left"}');
insert into public.ksh_portfolio_about (display_name, job_title, profile_image_path, introduction, specialties, experiences, skills, tools) values
  ('KALLASHINIKOV', 'WEB DEVELOPER', '', '웹 개발과 방송 자동화, 라이브 시스템을 다룹니다.', '["Web Development","Automation","Live Systems"]', '[]', '[]', '[]');
insert into public.ksh_portfolio_projects (id, sort_order, title, slug, short_description, description, purpose, features, development_period, role, technologies, process, cover_path, external_url, github_url, layout_type, status, is_featured, show_detail_button, sample) values
  ('80000000-0000-4000-8000-000000000000', 1, '자동엑셀', 'auto-excel', '', '스프레드시트 입력부터 집계까지 처리 흐름을 보여주는 예시입니다.', '', '[]', '', '', '{}', '', '', '', '', 'auto', 'draft', false, true, true),
  ('80000000-0000-4000-8000-000000000001', 2, '자동LED', 'auto-led', '', 'LED 월의 화면과 전환을 제어하는 예시입니다.', '', '[]', '', '', '{}', '', '', '', '', 'auto', 'draft', false, true, true),
  ('80000000-0000-4000-8000-000000000002', 3, '자동 조명', 'auto-lighting', '', '무대 조명 색상과 조명 각도를 바꾸는 예시입니다.', '', '[]', '', '', '{}', '', '', '', '', 'auto', 'draft', false, true, true),
  ('80000000-0000-4000-8000-000000000003', 4, 'HM크루 데이터센터', 'hm-data', '', '서버 상태와 처리량을 한눈에 보는 대시보드 예시입니다.', '', '[]', '', '', '{}', '', '', '', '', 'auto', 'draft', false, true, true),
  ('80000000-0000-4000-8000-000000000004', 5, '난사데이콘텐츠', 'nansa-day', '', '라이브 방송을 위한 스코어보드와 오버레이 예시입니다.', '', '[]', '', '', '{}', '', '', '', '', 'auto', 'draft', false, true, true);
insert into public.ksh_portfolio_media (id, sort_order, project_id, media_type, file_path, external_url, youtube_id, thumbnail_path, title, description, alt_text, aspect_ratio, object_fit, is_visible) values
  ('90000000-0000-4000-8000-000000000000', 1, '80000000-0000-4000-8000-000000000000', 'image', '/samples/sheet.webp', '', '', '', '엑셀 자동화 화면', '미리보기용 샘플', '엑셀 자동화 화면', '16/9', 'cover', true),
  ('90000000-0000-4000-8000-000000000001', 2, '80000000-0000-4000-8000-000000000000', 'video', '/samples/chart.mp4', '', '', '/samples/chart.webp', '실시간 데이터 처리', '미리보기용 샘플', '실시간 데이터 처리', '16/9', 'cover', true),
  ('90000000-0000-4000-8000-000000000002', 3, '80000000-0000-4000-8000-000000000000', 'image', '/samples/report.webp', '', '', '', '결과 데이터', '미리보기용 샘플', '결과 데이터', '16/9', 'cover', true),
  ('90000000-0000-4000-8000-000000000010', 4, '80000000-0000-4000-8000-000000000001', 'image', '/samples/led.webp', '', '', '', 'LED 시스템', '미리보기용 샘플', 'LED 시스템', '16/9', 'cover', true),
  ('90000000-0000-4000-8000-000000000011', 5, '80000000-0000-4000-8000-000000000001', 'video', '/samples/concert.mp4', '', '', '/samples/concert.webp', 'LED 연동 시연', '미리보기용 샘플', 'LED 연동 시연', '16/9', 'cover', true),
  ('90000000-0000-4000-8000-000000000020', 6, '80000000-0000-4000-8000-000000000002', 'image', '/samples/console.webp', '', '', '', '조명 제어 시스템', '미리보기용 샘플', '조명 제어 시스템', '16/9', 'cover', true),
  ('90000000-0000-4000-8000-000000000021', 7, '80000000-0000-4000-8000-000000000002', 'video', '/samples/lights.mp4', '', '', '/samples/lights.webp', '조명 작동 시연', '미리보기용 샘플', '조명 작동 시연', '16/9', 'cover', true),
  ('90000000-0000-4000-8000-000000000030', 8, '80000000-0000-4000-8000-000000000003', 'image', '/samples/dashboard.webp', '', '', '', '데이터 대시보드', '미리보기용 샘플', '데이터 대시보드', '16/9', 'cover', true),
  ('90000000-0000-4000-8000-000000000040', 9, '80000000-0000-4000-8000-000000000004', 'image', '/samples/stream.webp', '', '', '', '콘텐츠 화면', '미리보기용 샘플', '콘텐츠 화면', '16/9', 'cover', true),
  ('90000000-0000-4000-8000-000000000041', 10, '80000000-0000-4000-8000-000000000004', 'video', '/samples/score.mp4', '', '', '/samples/score.webp', '콘텐츠 시연', '미리보기용 샘플', '콘텐츠 시연', '16/9', 'cover', true);
insert into public.ksh_portfolio_navigation (id, sort_order, label, href, is_visible, open_new_tab) values
  ('70000000-0000-4000-8000-000000000000', 1, 'WORK', '/#projects', true, false),
  ('70000000-0000-4000-8000-000000000001', 2, 'ABOUT', '/about', true, false),
  ('70000000-0000-4000-8000-000000000002', 3, 'CONTACT', '/contact', true, false);

commit;
