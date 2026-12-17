import { NextResponse } from "next/server";
import {
  configured,
  correctPassword,
  signIn,
  signOut,
  sameOrigin,
} from "@/lib/session";

const failures = new Map<string, { count: number; until: number }>();
function response(status: number) {
  return NextResponse.json(
    { ok: status === 200 },
    { status, headers: { "Cache-Control": "private, no-store" } },
  );
}
export async function POST(req: Request) {
  if (!sameOrigin(req)) return response(403);
  if (!configured) return response(503);
  if (Number(req.headers.get("content-length")) > 4096) return response(413);
  // Per-process throttle. Trust the edge-supplied address only on Vercel.
  const address =
    process.env.VERCEL === "1"
      ? req.headers.get("x-vercel-forwarded-for") || "edge"
      : "local";
  const now = Date.now();
  for (const [id, limit] of failures)
    if (limit.until <= now) failures.delete(id);
  const attempt = failures.get(address) || {
    count: 0,
    until: now + 5 * 60 * 1000,
  };
  if (attempt.count >= 5) return response(429);
  failures.set(address, { ...attempt, count: attempt.count + 1 });
  const input = await req.json().catch(() => null);
  if (!correctPassword(input?.password)) {
    return response(401);
  }
  failures.delete(address);
  await signIn();
  return response(200);
}
export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return response(403);
  await signOut();
  return response(200);
}
