import { NextRequest } from "next/server";
import { bucket, publicBucket, filePattern } from "@/lib/model";
import { session } from "@/lib/db";
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ key: string[] }> },
) {
  const { key } = await params;
  if (!filePattern.test("/files/" + key.join("/")))
    return new Response(null, { status: 404 });
  const [scope, ...path] = key;
  const isPublic = scope === "public";
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const apiKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
  const headers = new Headers({ apikey: apiKey });
  if (!isPublic && req.cookies.getAll().some((c) => c.name.startsWith("sb-"))) {
    const db = await session();
    const { data } = await db.auth.getSession();
    if (data.session)
      headers.set("Authorization", "Bearer " + data.session.access_token);
  }
  const range = req.headers.get("range");
  if (range && /^bytes=\d*-\d*$/.test(range)) headers.set("Range", range);
  const res = await fetch(
    base +
      "/storage/v1/object/" +
      (isPublic ? "public/" + publicBucket : "authenticated/" + bucket) +
      "/" +
      path.join("/"),
    { headers, cache: "no-store", redirect: "error" },
  );
  if (!res.ok)
    return new Response(null, { status: res.status === 416 ? 416 : 404 });
  const out = new Headers({
    "Cache-Control": "private, no-store",
    "Content-Security-Policy": "default-src 'none'; sandbox",
  });
  for (const key of [
    "content-type",
    "content-range",
    "content-length",
    "accept-ranges",
  ]) {
    const h = res.headers.get(key);
    if (h) out.set(key, h);
  }
  return new Response(res.body, { headers: out, status: res.status });
}
