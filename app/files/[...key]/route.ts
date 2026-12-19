import { NextRequest } from "next/server";
import { bucket, publicBucket, filePattern } from "@/lib/model";
import { hasSession } from "@/lib/session";
import { isPublishedFile } from "@/lib/db";
export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ key: string[] }> },
) {
  const { key } = await params;
  const file = "/files/" + key.join("/");
  if (!filePattern.test(file)) return new Response(null, { status: 404 });
  const [scope, ...path] = key;
  const isPublic = scope === "public";
  const base = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  if (!isPublic && !(await hasSession()) && !(await isPublishedFile(file)))
    return new Response(null, { status: 404 });
  const apiKey = isPublic
    ? process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
    : process.env.SUPABASE_SECRET_KEY;
  if (!apiKey) return new Response(null, { status: 404 });
  const headers = new Headers({ apikey: apiKey });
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
