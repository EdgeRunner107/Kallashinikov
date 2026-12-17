create role anon;create role authenticated;create role service_role bypassrls;
 create schema storage;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(bucket_id text,name text,metadata jsonb);
 alter table storage.objects enable row level security;
 create function storage.allow_only_operation(op text) returns boolean language sql as $$select op='object.get_authenticated'$$;
 grant usage on schema storage to anon,authenticated,service_role;
 grant select,insert,delete on storage.objects to anon,authenticated,service_role;
