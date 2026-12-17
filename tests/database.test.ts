import { test } from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { readFile } from "node:fs/promises";
import { schema, changes, Site } from "../lib/model";

test("migration, RLS, ordered atomic save, moves, rollback and deletion", async () => {
  const db = new PGlite();
  await db.exec(await readFile("tests/storage.sql", "utf8"));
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
  await db.exec("set role anon");
  const pub = await snapshot();
  assert.equal(pub.projects.length + pub.media.length, 0);
  await assert.rejects(save(pub, pub));
  await db.exec("set role authenticated");
  await assert.rejects(save(pub, pub));
  await assert.rejects(
    db.query(
      "insert into storage.objects(bucket_id,name) values ('ksh-portfolio-private','gallery/test.webp')",
    ),
  );
  await db.exec("set role service_role");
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
    (
      await db.query<{ linked: boolean }>(
        "select ksh_portfolio_referenced($1) as linked",
        [next.media[8].file_path],
      )
    ).rows[0].linked,
    true,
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
  await db.exec("set role anon");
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
  await db.exec(`set role service_role`);
  const hidden = structuredClone(saved);
  hidden.projects[0].status = "private";
  await save(saved, hidden);
  await db.exec("set role anon");
  assert.equal(await visibleObjects(), 0);
  await db.exec(`set role service_role`);
  const last = await snapshot();
  await save(last, { ...last, projects: [], media: [] });
  assert.equal(
    (await db.query("delete from storage.objects returning name")).rows.length,
    1,
  );
  assert.equal((await snapshot()).projects.length, 0);
  await db.close();
});
