import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { schema, changes, Site } from "../lib/model";

test("migration, RLS, ordered atomic save, moves, rollback and deletion", async () => {
  const db = new PGlite();
  await db.exec(`create role anon; create role authenticated;
 create schema auth;create schema storage;
 create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(bucket_id text,name text,metadata jsonb);
 alter table storage.objects enable row level security;
 create function storage.allow_only_operation(op text) returns boolean language sql as $$select op='object.get_authenticated'$$;
 grant usage on schema storage,auth to anon,authenticated;
 grant select, insert, delete on storage.objects to anon, authenticated;`);
  await db.exec(await readFile("supabase/001_portfolio.sql", "utf8"));
  async function snapshot() {
    return schema.parse(
      (
        await db.query<{ s: Site }>(
          "select public.ksh_portfolio_snapshot() as s",
        )
      ).rows[0].s,
    );
  }
  const save = async (prev: Site, next: Site) =>
    db.query(
      "select public.ksh_portfolio_save($1,$2,$3)",
      Object.values(changes(prev, next)),
    );
  const uid = "aaaabbbb-cccc-4ddd-8eee-000000000000";
  await db.exec("set role anon");
  const pub = await snapshot();
  assert.equal(pub.projects.length + pub.media.length, 0);
  await assert.rejects(save(pub, pub));
  await db.exec("set role authenticated");
  await assert.rejects(save(pub, pub));
  await assert.rejects(
    db.query("insert into ksh_portfolio_admin_users(user_id) values ($1)", [
      uid,
    ]),
  );
  await db.exec(
    `reset role;insert into ksh_portfolio_admin_users(user_id) values ('${uid}');set test.uid='${uid}';set role authenticated;`,
  );
  const old = await snapshot(),
    next = structuredClone(old);
  const object =
    "projects/" +
    next.projects[4].id +
    "/images/" +
    crypto.randomUUID() +
    ".webp";
  await db.query(
    "insert into storage.objects(bucket_id,name) values ('ksh-portfolio-private',$1)",
    [object],
  );
  await assert.rejects(
    db.query(
      "insert into storage.objects(bucket_id,name) values ('ksh-portfolio-public',$1)",
      [object],
    ),
  );
  next.media[8].file_path = "/files/private/" + object;
  const visibleObjects = async () =>
    (await db.query("select * from storage.objects")).rows.length;
  assert.equal(old.projects.length, 5);
  next.projects.reverse();
  next.projects[0].status = "published";
  next.media[0].project_id = next.projects[0].id;
  next.media[0].is_visible = false;
  next.media.reverse();
  await save(old, next);
  await assert.rejects(save(old, next), /revision_conflict/);
  assert.equal(
    (await db.query("delete from storage.objects returning name")).rows.length,
    0,
  );
  const saved = await snapshot();
  assert.equal(saved.projects[0].id, next.projects[0].id);
  assert.deepEqual(
    saved.media.filter((m) => m.project_id === next.projects[0].id),
    next.media.filter((m) => m.project_id === next.projects[0].id),
  );
  const invalid = structuredClone(saved);
  invalid.media[0].project_id = crypto.randomUUID();
  await assert.rejects(save(saved, invalid), /media_parent_mismatch/);
  await db.exec("reset role;set test.uid='';set role anon");
  const visible = await snapshot();
  assert.equal(visible.projects.length, 1);
  assert.equal(visible.media.length, 2);
  assert.equal(await visibleObjects(), 1);
  await assert.rejects(
    db.query(
      "insert into storage.objects(bucket_id,name) values ('ksh-portfolio-private',$1)",
      [object],
    ),
  );
  await db.exec(`reset role;set test.uid='${uid}';set role authenticated`);
  const hidden = structuredClone(saved);
  hidden.projects[0].status = "private";
  await save(saved, hidden);
  await db.exec("reset role;set test.uid='';set role anon");
  assert.equal(await visibleObjects(), 0);
  await db.exec(`reset role;set test.uid='${uid}';set role authenticated`);
  const last = await snapshot();
  await save(last, { ...last, projects: [], media: [] });
  assert.equal(
    (await db.query("delete from storage.objects returning name")).rows.length,
    1,
  );
  assert.equal((await snapshot()).projects.length, 0);
  await db.close();
});
