"use client";
import Link from "next/link";
import {
  type Site,
  type Project,
  type Media,
  newMedia,
  youtube,
  newProject,
  maxBytes,
} from "@/lib/model";
import { Field, Toggle, Select, Sort, Strings } from "./fields";
import { Asset, Uploader } from "./upload";
import { Photo, Thumb } from "../media";
import { useState } from "react";
export type Props = { site: Site; change: (s: Site) => void };
export const projectStatus = {
  draft: "임시저장",
  published: "공개",
  private: "비공개",
};
export function List({ site, change }: Props) {
  const [search, filter] = useState("");
  const list = site.projects.filter((p) =>
    p.title.toLowerCase().includes(search.toLowerCase()),
  );
  function duplicate(p: Project) {
    const n = newProject(),
      copy = {
        ...p,
        updated_at: undefined,
        id: n.id,
        slug: n.slug,
        title: p.title + " 복제",
        status: n.status,
      };
    change({
      ...site,
      projects: [...site.projects, copy],
      media: [
        ...site.media,
        ...site.media
          .filter((m) => m.project_id === p.id)
          .map((m) => ({ ...m, id: crypto.randomUUID(), project_id: copy.id })),
      ],
    });
  }
  return (
    <>
      <div className="tools">
        <Link className="primary" href="/admin/projects/new">
          + 신규 프로젝트
        </Link>
        <input
          placeholder="프로젝트 검색"
          value={search}
          onChange={(e) => filter(e.target.value)}
        />
      </div>
      <p className="help">
        홈페이지에 표시하려면 프로젝트를 수정하고 ‘저장 및 공개’를 누르세요.
        순서 변경, 복제, 삭제는 저장 후 반영됩니다.
      </p>
      <Sort
        items={list}
        change={(projects) => {
          let i = 0;
          change({
            ...site,
            projects: site.projects.map((p) =>
              list.includes(p) ? projects[i++] : p,
            ),
          });
        }}
      >
        {(p) => {
          const media = site.media.filter((m) => m.project_id === p.id),
            images = media.filter((m) => m.media_type === "image");
          return (
            <div className="tools listItem">
              <div className="thumb">
                {p.cover_path ? (
                  <Photo src={p.cover_path} />
                ) : images[0] ? (
                  <Thumb item={images[0]} />
                ) : media[0] ? (
                  <Thumb item={media[0]} />
                ) : null}
              </div>
              <div className="grow">
                <strong>{p.title}</strong>
                <small>
                  {projectStatus[p.status]} {p.sample ? "· 샘플" : ""} · 이미지{" "}
                  {images.length} · 영상 {media.length - images.length} ·{" "}
                  {p.updated_at?.slice(0, 10)}
                </small>
              </div>
              {p.updated_at && (
                <Link href={"/admin/projects/" + p.id}>수정</Link>
              )}
              <button onClick={() => duplicate(p)}>복제</button>
              <button
                className="danger"
                onClick={() => {
                  if (
                    confirm(p.title + " 프로젝트와 소속 미디어를 삭제할까요?")
                  )
                    change({
                      ...site,
                      projects: site.projects.filter((x) => x !== p),
                      media: site.media.filter((m) => m.project_id !== p.id),
                    });
                }}
              >
                삭제
              </button>
            </div>
          );
        }}
      </Sort>
    </>
  );
}
export function ProjectEdit({ site, p, change }: Props & { p: Project }) {
  function update(delta: Partial<Project>) {
    change({
      ...site,
      projects: site.projects.map((x) =>
        x.id === p.id ? { ...x, ...delta } : x,
      ),
    });
  }
  const items = site.media.filter((m) => m.project_id === p.id);
  const folder = "projects/" + p.id + "/";
  function order(list: Media[]) {
    change({
      ...site,
      media: [...site.media.filter((m) => m.project_id !== p.id), ...list],
    });
  }
  function patch(m: Media, delta: Partial<Media>) {
    const updated = { ...m, ...delta };
    if (updated.project_id !== m.project_id)
      change({
        ...site,
        media: [...site.media.filter((x) => x !== m), updated],
      });
    else order(items.map((x) => (x === m ? updated : x)));
  }
  function add(type: Media["media_type"], paths?: string[]) {
    order([
      ...items,
      ...(paths || [""]).map((file_path) => ({
        ...newMedia(p.id, type),
        file_path,
      })),
    ]);
  }
  return (
    <>
      <div className="panel fields">
        <Field
          label="프로젝트명"
          value={p.title}
          onChange={(title) => update({ title })}
        />
        <Field
          label="URL 슬러그"
          value={p.slug}
          onChange={(slug) => update({ slug })}
        />
        <Select
          label="공개 상태"
          value={p.status}
          options={projectStatus}
          onChange={(v) => update({ status: v })}
        />
        <Select
          label="미디어 배치"
          value={p.layout_type}
          options={{
            auto: "자동",
            "1": "1열",
            "2": "2열",
            "3": "3열",
            slide: "가로 슬라이드",
          }}
          onChange={(layout_type) => update({ layout_type })}
        />
        <Toggle
          label="대표 프로젝트"
          value={p.is_featured}
          onChange={(is_featured) => update({ is_featured })}
        />
        <Toggle
          label="상세보기 버튼"
          value={p.show_detail_button}
          onChange={(show_detail_button) => update({ show_detail_button })}
        />
        {p.sample && (
          <Toggle
            label="샘플 표시"
            value={p.sample}
            onChange={(sample) => update({ sample })}
          />
        )}
        <Asset
          label="대표 이미지"
          value={p.cover_path}
          folder={folder + "images"}
          onChange={(cover_path) => update({ cover_path })}
        />
        {(
          [
            ["short_description", "한 줄 설명"],
            ["description", "상세 설명"],
            ["purpose", "제작 목적"],
            ["development_period", "개발 기간"],
            ["role", "담당 역할"],
            ["process", "개발 과정"],
            ["external_url", "외부 사이트"],
            ["github_url", "GitHub 링크"],
          ] as const
        ).map(([k, label]) => {
          const area = k === "description" || k === "process";
          return (
            <Field
              key={k}
              label={label}
              value={p[k]}
              area={area}
              hint={
                area
                  ? "# 제목, - 목록, ![대체 텍스트](HTTPS 이미지 주소) 형식을 지원합니다."
                  : ""
              }
              onChange={(v) => update({ [k]: v })}
            />
          );
        })}
        <Strings
          label="주요 기능"
          values={p.features}
          change={(features) => update({ features })}
        />
        <Strings
          label="기술 스택"
          values={p.technologies}
          change={(technologies) => update({ technologies })}
        />
      </div>
      <h2>미디어 · {items.length}</h2>
      <div className="tools">
        <Uploader
          folder={folder + "images"}
          multiple
          label="+ 이미지 추가"
          onChange={(paths) => add("image", paths)}
        />
        <button onClick={() => add("youtube")}>+ YouTube 추가</button>
        <Uploader
          folder={folder + "videos"}
          kind="video"
          label="+ 동영상 업로드"
          onChange={(paths) => add("video", paths)}
        />
        <button onClick={() => add("image")}>+ 외부 URL 추가</button>
      </div>
      <p className="help">
        이미지를 여러 장 선택하거나 이미지 추가 영역에 끌어다 놓으세요. 파일당
        최대 {maxBytes / 1048576} MB입니다. 외부 영상의 공개 범위는 원본 서비스
        설정을 따릅니다.
      </p>
      <Sort items={items} change={order}>
        {(m) => (
          <div className="fields">
            <div className="thumb large">
              <Thumb item={m} />
            </div>
            <div>
              <Toggle
                label="공개"
                value={m.is_visible}
                onChange={(is_visible) => patch(m, { is_visible })}
              />
              <Select
                label="소속 프로젝트"
                options={Object.fromEntries(
                  site.projects.map((x) => [x.id, x.title || "새 프로젝트"]),
                )}
                value={p.id}
                onChange={(project_id) => patch(m, { project_id })}
              />
            </div>
            <Select
              label="미디어 종류"
              options={{ image: "이미지", video: "동영상", youtube: "YouTube" }}
              value={m.media_type}
              onChange={(media_type) =>
                patch(m, {
                  media_type,
                  file_path: "",
                  external_url: "",
                  youtube_id: "",
                })
              }
            />
            {m.media_type !== "youtube" && (
              <Uploader
                label={m.file_path ? "원본 교체" : "파일 업로드"}
                folder={
                  folder + (m.media_type === "image" ? "images" : "videos")
                }
                kind={m.media_type}
                onChange={(paths) =>
                  patch(m, { file_path: paths[0], external_url: "" })
                }
              />
            )}
            <Field
              label={m.media_type === "youtube" ? "YouTube URL" : "외부 URL"}
              value={m.external_url}
              onChange={(external_url) =>
                patch(m, {
                  external_url,
                  file_path: "",
                  youtube_id:
                    m.media_type === "youtube" ? youtube(external_url) : "",
                })
              }
            />
            <Field
              label="미디어 제목"
              value={m.title}
              onChange={(title) => patch(m, { title })}
            />
            <Field
              label="설명"
              value={m.description}
              onChange={(description) => patch(m, { description })}
            />
            <Field
              label="이미지 ALT"
              value={m.alt_text}
              onChange={(alt_text) => patch(m, { alt_text })}
            />
            <Select
              label="표시 비율"
              value={m.aspect_ratio}
              options={{
                "16/9": "16:9",
                "4/3": "4:3",
                "3/2": "3:2",
                "1/1": "1:1",
                "21/9": "21:9",
              }}
              onChange={(aspect_ratio) => patch(m, { aspect_ratio })}
            />
            <Select
              label="채우기"
              value={m.object_fit}
              options={{ cover: "가득 채우기", contain: "전체 표시" }}
              onChange={(object_fit) => patch(m, { object_fit })}
            />
            <Asset
              label="커스텀 썸네일"
              folder={folder + "thumbnails"}
              value={m.thumbnail_path}
              onChange={(thumbnail_path) => patch(m, { thumbnail_path })}
            />
            <button
              className="danger"
              onClick={() => {
                if (confirm("이 미디어를 삭제할까요?"))
                  order(items.filter((x) => x !== m));
              }}
            >
              미디어 삭제
            </button>
          </div>
        )}
      </Sort>
    </>
  );
}
