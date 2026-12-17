"use client";
import { createContext, useContext, useState } from "react";
import {
  imgTypes,
  vidTypes,
  bucket,
  publicBucket,
  maxBytes,
  filePattern,
} from "@/lib/model";
import { client } from "./auth";
import { Photo } from "../media";
import { UploadCloud } from "lucide-react";
export const UploadContext = createContext<{
  busy: (flag: boolean) => void;
  track: (path: string) => void;
}>({ busy: () => {}, track: () => {} });
const types: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/gif": "gif",
  "image/webp": "webp",
  "video/mp4": "mp4",
  "video/webm": "webm",
};
async function upload(
  file: File,
  folder: string,
  progress: (n: number) => void,
) {
  const isPublic = ["branding", "icons"].includes(folder);
  const id = isPublic ? publicBucket : bucket;
  const path = folder + "/" + crypto.randomUUID() + "." + types[file.type];
  const location = "/files/" + (isPublic ? "public" : "private") + "/" + path;
  if (!filePattern.test(location)) throw new Error("업로드 경로 오류");
  const db = client();
  const {
    data: { session },
  } = await db.auth.getSession();
  if (!session) throw new Error("로그인이 필요합니다.");
  const { Upload } = await import("tus-js-client");
  await new Promise<void>((resolve, reject) => {
    new Upload(file, {
      endpoint:
        process.env.NEXT_PUBLIC_SUPABASE_URL!.replace(
          ".supabase.co",
          ".storage.supabase.co",
        ) + "/storage/v1/upload/resumable",
      headers: {
        authorization: "Bearer " + session.access_token,
        apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
      },
      metadata: {
        bucketName: id,
        objectName: path,
        contentType: file.type,
        cacheControl: "0",
      },
      chunkSize: 6 * 1024 * 1024,
      retryDelays: [0, 1500, 4000, 9000],
      uploadDataDuringCreation: true,
      removeFingerprintOnSuccess: true,
      onProgress: (sent, total) => progress(Math.round((100 * sent) / total)),
      onSuccess: () => resolve(),
      onError: () =>
        reject(new Error("업로드 실패 · 파일 용량과 저장 권한을 확인하세요.")),
    }).start();
  });
  const { data, error } = await db.storage.from(id).info(path);
  if (error || !data || Number(data.size ?? data.metadata?.size) !== file.size)
    throw new Error("저장한 파일을 확인하지 못했습니다.");
  return location;
}
export function Uploader({
  label,
  folder,
  kind = "image",
  multiple = false,
  onChange,
}: {
  label: string;
  folder: string;
  kind?: "image" | "video" | "both";
  multiple?: boolean;
  onChange: (paths: string[]) => void;
}) {
  const types =
    kind === "image"
      ? imgTypes
      : kind === "video"
        ? vidTypes
        : [...imgTypes, ...vidTypes];
  const [message, set] = useState(""),
    [running, start] = useState(false),
    ctx = useContext(UploadContext);
  async function send(list: FileList) {
    if (running || !list.length) return;
    const files = Array.from(list);
    if (!multiple && files.length > 1) return set("파일 한 개를 선택하세요.");
    if (
      files.some((f) => !types.includes(f.type) || f.size > maxBytes || !f.size)
    )
      return set(
        "지원 형식과 파일당 " + maxBytes / 1048576 + " MB 한도를 확인하세요.",
      );
    ctx.busy(true);
    start(true);
    const paths: string[] = [];
    try {
      for (const [i, f] of files.entries()) {
        const path = await upload(f, folder, (n) =>
          set(i + 1 + "/" + files.length + " · " + n + "%"),
        );
        ctx.track(path);
        paths.push(path);
      }
      set("업로드 완료 · 저장 시 반영");
    } catch (e) {
      set((e as Error).message);
    } finally {
      if (paths.length) onChange(paths);
      ctx.busy(false);
      start(false);
    }
  }
  return (
    <div
      className="upload"
      onDragOver={(e) => e.preventDefault()}
      onDrop={(e) => {
        e.preventDefault();
        void send(e.dataTransfer.files);
      }}
    >
      <label>
        <UploadCloud size={17} />
        {label}
        <input
          type="file"
          disabled={running}
          multiple={multiple}
          accept={types.join(",")}
          onChange={(e) => {
            if (e.target.files) void send(e.target.files);
            e.target.value = "";
          }}
        />
      </label>
      {message && <small role="status">{message}</small>}
    </div>
  );
}
export function Asset({
  label,
  folder,
  value,
  onChange,
  video = false,
}: {
  label: string;
  folder: string;
  value: string;
  onChange: (s: string) => void;
  video?: boolean;
}) {
  return (
    <div className="asset">
      <span>{label}</span>
      {value && (
        <div className="thumb">
          {/\.(mp4|webm)/i.test(value) ? (
            <video src={value} muted controls />
          ) : (
            <Photo src={value} fit="contain" />
          )}
        </div>
      )}
      <div className="tools">
        <Uploader
          label={value ? "교체" : "파일 선택"}
          folder={folder}
          kind={video ? "both" : "image"}
          onChange={(paths) => onChange(paths[0])}
        />
        {value && <button onClick={() => onChange("")}>제거</button>}
      </div>
    </div>
  );
}
