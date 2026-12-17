"use client";
import { Field, Strings, Sort, Select, Toggle } from "./fields";
import { Asset } from "./upload";
import type { Props } from "./projects";
import { useState } from "react";
import { client } from "./auth";

function Password() {
  const [msg, set] = useState("");
  return (
    <form
      className="panel fields"
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget,
          data = new FormData(form),
          password = String(data.get("pass"));
        if (password !== data.get("confirm"))
          return set("두 비밀번호가 다릅니다.");
        if (
          !confirm(
            "이 계정을 사용하는 다른 서비스의 로그인 비밀번호도 변경됩니다. 계속할까요?",
          )
        )
          return;
        const { error } = await client().auth.updateUser({ password });
        set(
          error
            ? "변경 실패 · 다시 로그인하고 비밀번호 정책을 확인하세요."
            : "비밀번호를 변경했습니다.",
        );
        form.reset();
      }}
    >
      <label className="field">
        새 비밀번호
        <input
          name="pass"
          type="password"
          minLength={8}
          required
          autoComplete="new-password"
        />
      </label>
      <label className="field">
        비밀번호 확인
        <input
          name="confirm"
          type="password"
          required
          autoComplete="new-password"
        />
      </label>
      <button>비밀번호 변경</button>
      <span>{msg}</span>
    </form>
  );
}
export function Settings({
  site,
  section,
  change,
}: Props & { section: string }) {
  const s = site.settings,
    a = site.about,
    h = s.hero_settings,
    t = s.theme_settings;
  function patch(delta: Partial<typeof s>) {
    change({ ...site, settings: { ...s, ...delta } });
  }
  function hero(delta: Partial<typeof h>) {
    patch({ hero_settings: { ...h, ...delta } });
  }
  function theme(delta: Partial<typeof t>) {
    patch({ theme_settings: { ...t, ...delta } });
  }
  function about(delta: Partial<typeof a>) {
    change({ ...site, about: { ...a, ...delta } });
  }
  if (section === "settings")
    return (
      <>
        <div className="panel fields">
          {(
            [
              ["site_name", "홈페이지 이름"],
              ["logo_text", "로고 텍스트"],
              ["site_description", "사이트 설명"],
              ["seo_title", "SEO 제목"],
              ["seo_description", "SEO 설명"],
              ["footer_text", "푸터 문구"],
              ["copyright", "저작권 표시"],
            ] as const
          ).map(([k, label]) => (
            <Field
              key={k}
              label={label}
              value={s[k]}
              onChange={(v) => patch({ [k]: v })}
            />
          ))}
          {(
            [
              ["logo_path", "로고 이미지"],
              ["favicon_path", "파비콘"],
              ["og_image_path", "공유 이미지"],
            ] as const
          ).map(([k, label]) => (
            <Asset
              key={k}
              label={label}
              folder={k === "favicon_path" ? "icons" : "branding"}
              value={s[k]}
              onChange={(v) => patch({ [k]: v })}
            />
          ))}
        </div>
        <h2>공유 Auth 계정</h2>
        <Password />
      </>
    );
  if (section === "design")
    return (
      <div className="panel fields">
        {(
          [
            ["bg", "배경색"],
            ["pink", "메인 네온"],
            ["cyan", "보조 네온"],
            ["text", "본문 색상"],
          ] as const
        ).map(([k, label]) => (
          <Field
            key={k}
            type="color"
            label={label + " · " + t[k]}
            value={t[k]}
            onChange={(v) => theme({ [k]: v })}
          />
        ))}
        {(
          [
            ["glow", "발광 강도", 0, 2, 0.1],
            ["space", "프로젝트 간격", 10, 100, 1],
            ["gap", "미디어 간격", 0, 60, 1],
          ] as const
        ).map(([k, label, min, max, step]) => (
          <Field
            key={k}
            type="range"
            label={label}
            min={min}
            max={max}
            step={step}
            value={t[k]}
            onChange={(v) => theme({ [k]: Number(v) })}
          />
        ))}
        <Select
          label="버튼 스타일"
          options={{ cut: "사선", square: "사각형" }}
          value={t.button}
          onChange={(button) => theme({ button })}
        />
        {(
          [
            ["animation", "애니메이션"],
            ["grid", "배경 그리드"],
            ["scan", "스캔라인"],
          ] as const
        ).map(([k, label]) => (
          <Toggle
            label={label}
            key={k}
            value={t[k]}
            onChange={(v) => theme({ [k]: v })}
          />
        ))}
      </div>
    );
  if (section === "hero")
    return (
      <div className="panel fields">
        <Toggle
          label="메인 비주얼 표시"
          value={h.visible}
          onChange={(visible) => hero({ visible })}
        />
        {(
          [
            ["eyebrow", "서브 타이틀"],
            ["top", "메인 타이틀 위"],
            ["bottom", "메인 타이틀 아래"],
            ["primary", "첫 버튼"],
            ["primaryHref", "첫 버튼 링크"],
            ["secondary", "두 번째 버튼"],
            ["secondaryHref", "두 번째 버튼 링크"],
          ] as const
        ).map(([k, label]) => (
          <Field
            key={k}
            label={label}
            value={h[k]}
            onChange={(v) => hero({ [k]: v })}
          />
        ))}
        {(
          [
            ["desktop", "PC 배경"],
            ["mobile", "모바일 배경"],
            ["poster", "동영상 포스터"],
          ] as const
        ).map(([k, label]) => (
          <Asset
            key={k}
            label={label}
            folder="hero"
            video={k !== "poster"}
            value={h[k]}
            onChange={(v) => hero({ [k]: v })}
          />
        ))}
        <Field
          label="배경 어두움 (%)"
          type="range"
          min={0}
          max={100}
          value={h.darkness}
          onChange={(v) => hero({ darkness: Number(v) })}
        />
        <Select
          label="배경 위치"
          value={h.position}
          options={Object.fromEntries(
            ["left", "center", "right"].flatMap((x) =>
              ["top", "center", "bottom"].map((y) => [
                x + " " + y,
                x + " · " + y,
              ]),
            ),
          )}
          onChange={(position) => hero({ position })}
        />
        <Select
          label="텍스트 정렬"
          value={h.align}
          options={{ left: "왼쪽", center: "중앙", right: "오른쪽" }}
          onChange={(align) => hero({ align })}
        />
      </div>
    );
  if (section === "about")
    return (
      <div className="panel fields">
        {!a.skills.length && !a.tools.length && (
          <button
            className="wide"
            onClick={() =>
              about({
                skills: [
                  "React",
                  "Next.js",
                  "JavaScript",
                  "TypeScript",
                  "Python",
                  "Supabase",
                  "PostgreSQL",
                  "Vercel",
                ],
                tools: ["GitHub", "OBS", "Broadcast Automation"],
              })
            }
          >
            예시 기술과 도구 불러오기
          </button>
        )}
        <Asset
          label="프로필 이미지"
          value={a.profile_image_path}
          folder="about"
          onChange={(profile_image_path) => about({ profile_image_path })}
        />
        {(
          [
            ["display_name", "활동명"],
            ["job_title", "직업"],
            ["introduction", "자기소개"],
          ] as const
        ).map(([k, label]) => (
          <Field
            key={k}
            label={label}
            area={k === "introduction"}
            value={a[k]}
            onChange={(v) => about({ [k]: v })}
          />
        ))}
        {(
          [
            ["specialties", "전문 분야"],
            ["experiences", "경력"],
            ["skills", "기술 스택"],
            ["tools", "프로그램 및 도구"],
          ] as const
        ).map(([k, label]) => (
          <Strings
            key={k}
            label={label}
            values={a[k]}
            change={(v) => about({ [k]: v })}
          />
        ))}
      </div>
    );
  if (section === "gallery")
    return (
      <>
        <button
          onClick={() =>
            change({
              ...site,
              gallery: [
                ...site.gallery,
                {
                  id: crypto.randomUUID(),
                  title: "",
                  description: "",
                  image_path: "",
                  is_visible: true,
                },
              ],
            })
          }
        >
          + 사진 추가
        </button>
        <Sort
          items={site.gallery}
          change={(gallery) => change({ ...site, gallery })}
        >
          {(g) => {
            const update = (delta: Partial<typeof g>) =>
              change({
                ...site,
                gallery: site.gallery.map((x) =>
                  x === g ? { ...x, ...delta } : x,
                ),
              });
            return (
              <div className="fields">
                <Asset
                  label="사진"
                  folder="gallery"
                  value={g.image_path}
                  onChange={(image_path) => update({ image_path })}
                />
                <Field
                  label="제목"
                  value={g.title}
                  onChange={(title) => update({ title })}
                />
                <Field
                  label="설명"
                  value={g.description}
                  onChange={(description) => update({ description })}
                />
                <Toggle
                  label="공개"
                  value={g.is_visible}
                  onChange={(is_visible) => update({ is_visible })}
                />
                <button
                  onClick={() =>
                    change({
                      ...site,
                      gallery: site.gallery.filter((x) => x !== g),
                    })
                  }
                >
                  삭제
                </button>
              </div>
            );
          }}
        </Sort>
      </>
    );
  const menu = section === "navigation",
    key = menu ? "navigation" : "contacts",
    rows = site[key];
  type Row = (typeof rows)[number];
  const save = (next: Row[]) => change({ ...site, [key]: next });
  return (
    <>
      <button
        onClick={() =>
          save([
            ...rows,
            {
              id: crypto.randomUUID(),
              label: "",
              href: menu ? "/" : "",
              is_visible: true,
              ...(menu
                ? { open_new_tab: false }
                : { type: "email", value: "" }),
            },
          ])
        }
      >
        + {menu ? "메뉴" : "연락처"} 추가
      </button>
      <Sort<Row> items={rows} change={save}>
        {(r) => {
          const patch = (delta: Partial<Row>) =>
            save(rows.map((x) => (x === r ? { ...x, ...delta } : x)));
          return (
            <div className="fields">
              <Field
                label="표시 이름"
                value={r.label}
                onChange={(label) => patch({ label })}
              />
              {"type" in r ? (
                <>
                  <Select
                    label="유형"
                    options={{
                      email: "이메일",
                      phone: "전화",
                      kakao: "카카오톡",
                      instagram: "인스타그램",
                      github: "GitHub",
                      youtube: "YouTube",
                      other: "기타",
                    }}
                    value={r.type}
                    onChange={(type) => patch({ type })}
                  />
                  <Field
                    label="표시 값"
                    value={r.value}
                    onChange={(value) =>
                      patch({
                        value,
                        href:
                          r.type === "email"
                            ? "mailto:" + value
                            : r.type === "phone"
                              ? "tel:" + value
                              : r.href,
                      })
                    }
                  />
                </>
              ) : (
                <Toggle
                  label="새 창에서 열기"
                  value={r.open_new_tab}
                  onChange={(open_new_tab) => patch({ open_new_tab })}
                />
              )}
              <Field
                label="이동 링크"
                value={r.href}
                onChange={(href) => patch({ href })}
              />
              <Toggle
                label="공개"
                value={r.is_visible}
                onChange={(is_visible) => patch({ is_visible })}
              />
              <button onClick={() => save(rows.filter((x) => x !== r))}>
                삭제
              </button>
            </div>
          );
        }}
      </Sort>
    </>
  );
}
