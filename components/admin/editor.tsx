"use client";
import { useEffect, useState, useRef } from "react";
import Link from "next/link";
import { LogOut } from "lucide-react";
import { type Site, type Project, schema } from "@/lib/model";
import { Portfolio, Brand, notifyPortfolioSaved } from "../portfolio";
import { CyberInput, CyberButton } from "../cyber";
import { sections } from "./sections";
import { Settings } from "./settings";
import { List, ProjectEdit, projectStatus } from "./projects";
import { UploadContext } from "./upload";

async function logout() {
  const result = await fetch("/api/session", {
    method: "DELETE",
    headers: { "Content-Type": "application/json" },
  });
  if (result.ok) location.replace("/admin");
}
export function Login() {
  const [error, set] = useState(""),
    [busy, start] = useState(false);
  return (
    <main className="login">
      <form
        className="cms panel"
        method="post"
        onSubmit={async (e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const password = new FormData(form).get("password");
          start(true);
          set("");
          try {
            const res = await fetch("/api/session", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ password }),
            });
            if (res.ok) {
              location.replace("/admin");
              return;
            }
            form.reset();
            set(
              res.status === 401
                ? "비밀번호가 올바르지 않습니다."
                : res.status === 429
                  ? "로그인 시도가 많습니다. 5분 후 다시 시도하세요."
                  : "서버 설정을 확인하세요.",
            );
          } catch {
            set("서버 연결을 확인하세요.");
          } finally {
            start(false);
          }
        }}
      >
        <Brand />
        <h1>ADMIN ACCESS</h1>
        <label className="field">
          PASSWORD
          <CyberInput
            type="password"
            name="password"
            autoComplete="current-password"
            required
            maxLength={1024}
          />
        </label>
        {error && (
          <p role="alert">
            <b>ACCESS DENIED</b>
            {error}
          </p>
        )}
        <CyberButton type="submit" disabled={busy}>
          {busy ? "VERIFYING…" : "ACCESS SYSTEM"}
        </CyberButton>
      </form>
    </main>
  );
}
function Dashboard({ site: s }: { site: Site }) {
  const images = s.media.filter((m) => m.media_type === "image").length;
  const count = (v: string) => s.projects.filter((p) => p.status === v).length;
  return (
    <>
      <div className="stats">
        {[
          ["전체 프로젝트", s.projects.length],
          ["공개", count("published")],
          ["비공개", count("private")],
          ["임시저장", count("draft")],
          ["이미지", images],
          ["영상", s.media.length - images],
          ["전용 저장소", ((s.usage || 0) / 1048576).toFixed(2) + " MB"],
        ].map(([label, n]) => (
          <div key={label} className="panel">
            {label}
            <b>{n}</b>
          </div>
        ))}
      </div>
      <h2>최근 수정 프로젝트</h2>
      <div className="recent">
        {s.projects
          .slice()
          .sort((a, b) =>
            (b.updated_at || "").localeCompare(a.updated_at || ""),
          )
          .slice(0, 6)
          .map((p) => (
            <Link key={p.id} href={"/admin/projects/" + p.id}>
              {p.title}
              <small>
                {projectStatus[p.status]} · {p.updated_at?.slice(0, 10)} ↗
              </small>
            </Link>
          ))}
      </div>
      <div className="tools">
        <Link className="primary" href="/admin/projects/new">
          + 프로젝트 등록
        </Link>
        <Link href="/" target="_blank">
          홈페이지 열기 ↗
        </Link>
      </div>
    </>
  );
}
export function Editor({
  site,
  section,
  id,
  draft,
}: {
  site: Site;
  section: string;
  id?: string;
  draft?: Project;
}) {
  const [data, change] = useState(
    draft ? { ...site, projects: [...site.projects, draft] } : site,
  );
  const [dirty, mark] = useState(false),
    [busy, start] = useState(false),
    [preview, show] = useState(false),
    [message, notify] = useState(""),
    [pending, uploads] = useState(0);
  const tracked = useRef<string[]>([]);
  const p = data.projects.find((p) => p.id === (draft?.id || id));
  const isDraft = p?.status === "draft";
  const path = p
    ? "projects/" + p.slug
    : section === "contact"
      ? "contact"
      : ["about", "gallery"].includes(section)
        ? "about"
        : "";
  useEffect(() => {
    if (!dirty && !pending) return;
    const leave = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    const navigate = (e: MouseEvent) => {
      const a = (e.target as Element).closest("a");
      if (
        a &&
        a.target !== "_blank" &&
        !confirm("저장하지 않은 변경사항이 있습니다. 페이지를 떠날까요?")
      ) {
        e.preventDefault();
        e.stopPropagation();
      }
    };
    addEventListener("beforeunload", leave);
    document.addEventListener("click", navigate, true);
    return () => {
      removeEventListener("beforeunload", leave);
      document.removeEventListener("click", navigate, true);
    };
  }, [dirty, pending]);
  const update = (s: Site) => {
    change(s);
    mark(true);
    notify("");
  };
  async function save(status?: Project["status"]) {
    const candidate =
      status && p
        ? {
            ...data,
            projects: data.projects.map((x) =>
              x === p ? { ...x, status } : x,
            ),
          }
        : data;
    if (
      candidate.projects.some(
        (x) =>
          x.status === "published" &&
          (x.sample ||
            x.cover_path.startsWith("/samples/") ||
            candidate.media.some(
              (m) =>
                m.project_id === x.id &&
                (m.file_path.startsWith("/samples/") ||
                  m.thumbnail_path.startsWith("/samples/")),
            )),
      )
    )
      return notify("샘플 파일을 교체하거나 삭제한 후 샘플 표시를 해제하세요.");
    const v = schema.safeParse(candidate);
    if (!v.success) {
      const issue = v.error.issues[0];
      return notify(issue.path.join(" · ") + " — " + issue.message);
    }
    start(true);
    notify("저장 중…");
    try {
      const response = await fetch("/api/cms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ site: v.data, uploads: tracked.current }),
      });
      const result = await response.json();
      if (!response.ok) return notify(result.error || "저장 실패");
      change(result.site);
      mark(false);
      tracked.current = [];
      notifyPortfolioSaved(result.site.settings.revision);
      notify(
        result.cleanupFailed
          ? "저장 완료 · 일부 미사용 파일은 보관되었습니다."
          : "저장 완료",
      );
      if (draft)
        setTimeout(() => location.replace("/admin/projects/" + draft.id), 150);
    } catch {
      notify("서버 연결을 확인하고 저장 상태를 다시 확인하세요.");
    } finally {
      start(false);
    }
  }
  if (preview)
    return (
      <>
        <button className="closePreview" onClick={() => show(false)}>
          미리보기 닫기 ×
        </button>
        <Portfolio preview site={data} path={path} />
      </>
    );
  return (
    <div className="cms admin">
      <aside>
        <Brand />
        <nav>
          {Object.entries(sections).map(([part, label]) => (
            <Link
              key={part}
              className={part === section ? "active" : ""}
              href={"/admin" + (part ? "/" + part : "")}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="tools">
          <Link href="/" target="_blank">
            홈 ↗
          </Link>
          <button
            onClick={() => {
              if (!dirty || confirm("수정사항을 버리고 로그아웃할까요?"))
                void logout();
            }}
          >
            <LogOut size={15} /> 로그아웃
          </button>
        </div>
      </aside>
      <main>
        <small>
          {String(Object.keys(sections).indexOf(section) + 1).padStart(2, "0")}{" "}
          / KALLASHINIKOV CMS
        </small>
        <h1>
          {draft ? "프로젝트 등록" : p ? "프로젝트 편집" : sections[section]}
        </h1>
        {p && p.status !== "published" && (
          <p className="help">
            {projectStatus[p.status]} 상태에서는 관리자만 볼 수 있습니다.
            홈페이지에 표시하려면 <strong>저장 및 공개</strong>를 누르세요.
          </p>
        )}
        <UploadContext.Provider
          value={{
            track: (path) => tracked.current.push(path),
            busy: (flag) => uploads((n) => n + (flag ? 1 : -1)),
          }}
        >
          <fieldset disabled={busy || pending > 0}>
            {!section ? (
              <Dashboard site={data} />
            ) : section === "projects" ? (
              p ? (
                <ProjectEdit site={data} p={p} change={update} />
              ) : (
                <List site={data} change={update} />
              )
            ) : (
              <Settings section={section} site={data} change={update} />
            )}
          </fieldset>
        </UploadContext.Provider>
        {section && (
          <div className="tools dock">
            <div role="status">
              {pending
                ? "파일 업로드 중…"
                : message || (dirty ? "저장 전" : "")}
            </div>
            <Link href={p ? "/admin/projects" : "/admin"}>취소</Link>
            {p && (
              <button
                disabled={busy || pending > 0}
                onClick={() => save("draft")}
              >
                임시저장
              </button>
            )}
            <button
              disabled={busy || pending > 0}
              onClick={() => {
                const valid = schema.safeParse(data);
                if (valid.success) show(true);
                else notify("미리보기 · " + valid.error.issues[0].message);
              }}
            >
              미리보기
            </button>
            {!isDraft && (
              <button
                disabled={busy || pending > 0}
                className="primary"
                onClick={() => save()}
              >
                저장
              </button>
            )}
            {p && p.status !== "published" && (
              <button
                disabled={busy || pending > 0}
                className={isDraft ? "primary" : "publish"}
                onClick={() => save("published")}
              >
                저장 및 공개
              </button>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
