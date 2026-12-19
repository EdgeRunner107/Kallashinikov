// Local test double only. No production credentials or remote database.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
const sandbox = new PGlite();
const secret = process.env.SUPABASE_SECRET_KEY;
if (!secret || process.env.KSH_TEST_MODE !== "yes")
  throw Error("Use the isolated Playwright configuration");
const permits = new Map();
const host = "http://127.0.0.1:3111";
const files = new Map();
await sandbox.exec(await readFile("tests/storage.sql", "utf8"));
await sandbox.exec(await readFile("supabase/001_portfolio.sql", "utf8"));
createServer(async (req, res) => {
  const path = new URL(req.url, host).pathname;
  const privileged = req.headers.apikey === secret;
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
    if (path.startsWith("/storage/v1/object/upload/sign/") && privileged) {
      const name = path.split("/sign/")[1],
        token = randomUUID();
      permits.set(token, name);
      return send({ url: "/object/upload/sign/" + name + "?token=" + token });
    }
    if (path.startsWith("/rest/v1/rpc/")) {
      const name = path.split("/").pop();
      if (
        ![
          "ksh_portfolio_referenced",
          "ksh_portfolio_snapshot",
          "ksh_portfolio_save",
        ].includes(name)
      )
        return send({}, 404);
      const data = await sandbox.transaction(async (tx) => {
        await tx.exec(
          "set local role " + (privileged ? "service_role" : "anon"),
        );
        const args = JSON.parse(buffer.toString() || "{}");
        const save = name.endsWith("_save"),
          ref = name.endsWith("_referenced");
        return (
          await tx.query(
            "select public." +
              name +
              (save ? "($1,$2,$3)" : ref ? "($1)" : "()") +
              " as value",
            save
              ? [args.payload, args.removed, args.parents]
              : ref
                ? [args.path]
                : [],
          )
        ).rows[0].value;
      });
      return send(data);
    }
    if (path === "/storage/v1/upload/resumable/sign") {
      const meta = Object.fromEntries(
        req.headers["upload-metadata"].split(",").map((p) => {
          const [k, v] = p.split(" ");
          return [k, Buffer.from(v, "base64").toString()];
        }),
      );
      const permit = req.headers["x-signature"];
      if (
        !permit ||
        permits.get(permit) !== meta.bucketName + "/" + meta.objectName
      )
        return send({}, 403);
      permits.delete(permit);
      files.set(meta.objectName, { type: meta.contentType, buffer });
      res.setHeader("Location", host + path + "/" + randomUUID());
      res.setHeader("Tus-Resumable", "1.0.0");
      res.setHeader("Upload-Offset", buffer.length);
      return send({}, 201);
    }
    if (path.startsWith("/storage/v1/object/")) {
      if (path.includes("/ksh-portfolio-private/") && !privileged)
        return send({}, 404);
      if (req.method === "DELETE" && privileged) {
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
