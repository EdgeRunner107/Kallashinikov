import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { admin } from "@/lib/db";
import { sameOrigin } from "@/lib/session";
import { bucket, publicBucket, maxBytes, filePattern } from "@/lib/model";
const extensions = new Map([
  ["image/jpeg", "jpg"],
  ["image/png", "png"],
  ["image/gif", "gif"],
  ["image/webp", "webp"],
  ["video/mp4", "mp4"],
  ["video/webm", "webm"],
]);
function reply(data: object, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}
export async function POST(req: Request) {
  if (!sameOrigin(req)) return reply({}, 403);
  const db = await admin();
  if (!db) return reply({}, 403);
  const body = await req.json().catch(() => null);
  const ext = extensions.get(body?.type);
  if (
    !body ||
    !ext ||
    !Number.isSafeInteger(body.size) ||
    body.size < 1 ||
    body.size > maxBytes ||
    typeof body.folder !== "string"
  )
    return reply({}, 400);
  const { folder, size, type } = body;
  const video = type.startsWith("video/");
  const isPublic = folder === "branding" || folder === "icons";
  if (
    !/^(branding|icons|hero|gallery|about|projects\/[a-f0-9-]{36}\/(images|videos|thumbnails))$/.test(
      folder,
    ) ||
    (video && folder !== "hero" && !folder.endsWith("/videos")) ||
    (!video && folder.endsWith("/videos"))
  )
    return reply({}, 400);
  const prefix = isPublic ? "/files/public/" : "/files/private/";
  const store = db.storage.from(isPublic ? publicBucket : bucket);
  if (body.action === "prepare") {
    const path = folder + "/" + randomUUID() + "." + ext;
    const { data, error } = await store.createSignedUploadUrl(path, {
      upsert: false,
    });
    if (error || !data) return reply({}, 502);
    return reply({ path, token: data.token });
  }
  if (
    body.action === "verify" &&
    typeof body.path === "string" &&
    body.path.startsWith(folder + "/") &&
    body.path.endsWith("." + ext) &&
    filePattern.test(prefix + body.path)
  ) {
    const { data, error } = await store.info(body.path);
    if (
      error ||
      !data ||
      Number(data.size ?? data.metadata?.size) !== size ||
      (data.metadata?.mimetype && data.metadata.mimetype !== type)
    )
      return reply({}, 422);
    return reply({ location: prefix + body.path });
  }
  return reply({}, 400);
}
