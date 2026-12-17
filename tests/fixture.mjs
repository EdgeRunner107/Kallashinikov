// Local test double only. No production credentials or remote database.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
const sandbox = new PGlite();
const uid = randomUUID();
const user = {
  id: uid,
  aud: "authenticated",
  role: "authenticated",
  email: "editor@example.test",
  app_metadata: {},
  user_metadata: {},
  created_at: new Date().toISOString(),
};
const member = { ...user, id: randomUUID(), email: "reader@example.test" };
const jwt = (u) =>
  [
    { alg: "HS256", typ: "JWT" },
    { sub: u.id, role: u.role, exp: Math.floor(Date.now() / 1000) + 3600 },
    randomUUID(),
  ]
    .map((x) => Buffer.from(JSON.stringify(x)).toString("base64url"))
    .join(".");
const accounts = new Map([
  [user, jwt(user)],
  [member, jwt(member)],
]);
const host = "http://127.0.0.1:3111";
const files = new Map();
await sandbox.exec(`create role anon; create role authenticated;
 create schema auth;create schema storage;
 create function auth.uid() returns uuid language sql as $$select nullif(current_setting('test.uid',true),'')::uuid$$;
 create table storage.buckets(id text primary key,name text,public boolean,file_size_limit bigint,allowed_mime_types text[]);
 create table storage.objects(bucket_id text,name text,metadata jsonb);
 alter table storage.objects enable row level security;
 create function storage.allow_only_operation(op text) returns boolean language sql as $$select op='object.get_authenticated'$$;
 grant usage on schema storage,auth to anon,authenticated;
 grant select on storage.objects to anon, authenticated;`);
await sandbox.exec(await readFile("supabase/001_portfolio.sql", "utf8"));
await sandbox.query(
  "insert into public.ksh_portfolio_admin_users(user_id) values ($1)",
  [uid],
);
createServer(async (req, res) => {
  const path = new URL(req.url, host).pathname;
  const who = [...accounts].find(
    ([, token]) => req.headers.authorization === "Bearer " + token,
  )?.[0];
  const send = (body, status = 200) => {
    res.statusCode = status;
    res.end(JSON.stringify(body));
  };
  res.setHeader("Content-Type", "application/json");
  res.setHeader("Access-Control-Allow-Origin", "http://127.0.0.1:3110");
  res.setHeader(
    "Access-Control-Allow-Headers",
    req.headers["access-control-request-headers"] || "*",
  );
  res.setHeader(
    "Access-Control-Allow-Methods",
    "GET,POST,PUT,PATCH,DELETE,HEAD,OPTIONS",
  );
  res.setHeader(
    "Access-Control-Expose-Headers",
    "Location,Upload-Offset,Tus-Resumable",
  );
  if (req.method === "OPTIONS") return send({});
  const chunks = [];
  for await (const c of req) chunks.push(c);
  const buffer = Buffer.concat(chunks);
  try {
    if (path === "/auth/v1/token") {
      const u = JSON.parse(buffer).email === user.email ? user : member;
      return send({
        access_token: accounts.get(u),
        token_type: "bearer",
        expires_in: 3600,
        refresh_token: randomUUID(),
        user: u,
      });
    }
    if (path === "/auth/v1/user") return send(who || {}, who ? 200 : 401);
    if (path === "/auth/v1/logout") return send({}, 204);
    if (path.startsWith("/rest/v1/rpc/")) {
      const name = path.split("/").pop();
      if (
        ![
          "ksh_portfolio_is_admin",
          "ksh_portfolio_snapshot",
          "ksh_portfolio_save",
        ].includes(name)
      )
        return send({}, 404);
      const data = await sandbox.transaction(async (tx) => {
        await tx.exec("set local role " + (who ? "authenticated" : "anon"));
        await tx.query("select set_config('test.uid',$1,true)", [
          who?.id || "",
        ]);
        const args = JSON.parse(buffer.toString() || "{}");
        const save = name.endsWith("_save");
        return (
          await tx.query(
            "select public." +
              name +
              (save ? "($1,$2,$3)" : "()") +
              " as value",
            save ? [args.payload, args.removed, args.parents] : [],
          )
        ).rows[0].value;
      });
      return send(data);
    }
    if (path === "/storage/v1/upload/resumable" && who === user) {
      const meta = Object.fromEntries(
        req.headers["upload-metadata"].split(",").map((p) => {
          const [k, v] = p.split(" ");
          return [k, Buffer.from(v, "base64").toString()];
        }),
      );
      files.set(meta.objectName, { type: meta.contentType, buffer });
      res.setHeader("Location", host + path + "/" + randomUUID());
      res.setHeader("Tus-Resumable", "1.0.0");
      res.setHeader("Upload-Offset", buffer.length);
      return send({}, 201);
    }
    if (path.startsWith("/storage/v1/object/")) {
      if (req.method === "DELETE" && who === user) {
        return send(
          JSON.parse(buffer).prefixes.map((name) => {
            files.delete(name);
            return { name };
          }),
        );
      }
      const key = path
        .split("ksh-portfolio-")
        .pop()
        .split("/")
        .slice(1)
        .join("/");
      const file = files.get(key);
      if (!file) return send({}, 404);
      if (path.includes("/info/"))
        return send({
          name: key,
          size: file.buffer.length,
          metadata: { size: file.buffer.length },
        });
      res.setHeader("Content-Type", file.type);
      res.end(file.buffer);
      return;
    }
    return send({}, 404);
  } catch (e) {
    console.log(path, e.message);
    return send({ message: e.message }, 400);
  }
}).listen(3111, "127.0.0.1", () => console.log("Isolated DB ready"));
