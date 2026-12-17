import { sameOrigin } from "@/lib/session";
import { admin, snapshot } from "@/lib/db";
import {
  bucket,
  publicBucket,
  prefix,
  files,
  changes,
  schema,
  filePattern,
} from "@/lib/model";
import { revalidateTag, revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";

export async function POST(req: NextRequest) {
  const fail = (error: string, status = 400) =>
    NextResponse.json({ error }, { status });
  if (!sameOrigin(req)) return fail("잘못된 요청입니다.", 403);
  const db = await admin();
  if (!db) return fail("관리자 로그인이 필요합니다.", 403);
  const raw = await req.json().catch(() => null);
  if (!raw) return fail("요청 본문을 확인하세요.");
  const result = schema.safeParse(raw.site);
  if (!result.success) return fail(result.error.issues[0].message);
  const before = await snapshot(db);
  const next = result.data;
  if (
    next.projects.some(
      (p) =>
        p.status === "published" &&
        (p.sample ||
          p.cover_path.startsWith("/samples/") ||
          next.media.some(
            (m) =>
              m.project_id === p.id &&
              (m.file_path.startsWith("/samples/") ||
                m.thumbnail_path.startsWith("/samples/")),
          )),
    )
  )
    return fail("공개 전 샘플 콘텐츠를 교체하세요.");
  if (before.settings.revision !== next.settings.revision)
    return fail(
      "다른 창에서 먼저 저장했습니다. 새로고침 후 다시 시도하세요.",
      409,
    );
  const { error } = await db.rpc(prefix + "save", changes(before, next));
  if (error)
    return fail(
      error.message === "revision_conflict"
        ? "다른 창에서 수정되었습니다. 새로고침해 주세요."
        : "저장에 실패했습니다. 입력값과 권한을 확인하세요.",
      409,
    );
  revalidateTag("portfolio", { expire: 0 });
  revalidatePath("/", "layout");
  const kept = new Set(files(next));
  const obsolete = [
    ...new Set([...files(before), ...files(raw.uploads)]),
  ].filter((v) => filePattern.test(v) && !kept.has(v));
  let cleanupFailed = false;
  for (const [scope, id] of [
    ["private", bucket],
    ["public", publicBucket],
  ]) {
    const paths = obsolete
      .filter((p) => p.startsWith("/files/" + scope + "/"))
      .map((p) => p.split("/").slice(3).join("/"));
    if (paths.length) {
      // A service key bypasses RLS. Recheck all live references before cleanup.
      const safe: string[] = [];
      for (const name of paths) {
        const { data: linked, error } = await db.rpc(prefix + "referenced", {
          path: "/files/" + scope + "/" + name,
        });
        if (!error && linked === false) safe.push(name);
        if (error) cleanupFailed = true;
      }
      if (!safe.length) continue;
      const removed = await db.storage.from(id).remove(safe);
      if (removed.error || removed.data.length !== safe.length)
        cleanupFailed = true;
    }
  }
  return NextResponse.json({ site: await snapshot(db), cleanupFailed });
}
