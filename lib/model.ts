import { z } from "zod";

export const prefix = "ksh_portfolio_";
export const bucket = "ksh-portfolio-private";
export const publicBucket = "ksh-portfolio-public";
export const maxBytes =
  Number(process.env.NEXT_PUBLIC_STORAGE_MAX_BYTES) || 50 * 1024 * 1024;
export const imgTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
export const vidTypes = ["video/mp4", "video/webm"];
export function https(value: string) {
  try {
    const u = new URL(value);
    return (
      /^https:\/\/[^\s\\]+$/i.test(value) &&
      !u.username &&
      !u.password &&
      /^[\w.-]+\.[a-z]{2,}$/i.test(u.hostname) &&
      !u.hostname.endsWith(".local")
    );
  } catch {
    return false;
  }
}
export function youtube(value: string) {
  try {
    const url = new URL(value);
    if (!https(value)) return "";
    const host = url.hostname.replace(/^(www\.|m\.)/, "");
    const id =
      host === "youtu.be"
        ? url.pathname.slice(1)
        : ["youtube.com", "youtube-nocookie.com"].includes(host)
          ? url.pathname === "/watch"
            ? url.searchParams.get("v")
            : url.pathname.match(/^\/(?:shorts|embed)\/([\w-]{11})\/?$/)?.[1]
          : "";
    return id && /^[\w-]{11}$/.test(id) ? id : "";
  } catch {
    return "";
  }
}
export function link(s: string) {
  return /^\/(?!\/)[^\s\\]*$/.test(s) || /^#[\w-]+$/.test(s) || https(s);
}
export function contactLink(s: string) {
  return link(s) || /^(mailto:[^@\s?]+@[\w.-]+|tel:\+?[\d -]+)$/i.test(s);
}
export const filePattern =
  /^\/files\/(private|public)\/(?:branding|hero|about|gallery|icons|projects\/[0-9a-f-]{36}\/(?:images|videos|thumbnails))\/[0-9a-f-]{36}\.(?:jpg|jpeg|png|gif|webp|mp4|webm)$/;
export function validAsset(value: string) {
  return (
    filePattern.test(value) ||
    /^\/(?:samples\/[\w-]+\.(?:webp|mp4)|(?:neon-city|seoul)\.webp)$/.test(
      value,
    ) ||
    https(value)
  );
}
const s = z.string(),
  f = z.boolean(),
  id = z.string().uuid(),
  asset = s.refine(
    (v) => !v || validAsset(v),
    "파일 경로나 HTTPS 주소를 확인하세요",
  ),
  url = s.refine((v) => !v || https(v), "HTTPS 주소가 필요합니다"),
  title = s.trim().min(1, "필수 항목입니다"),
  href = s.refine(link, "링크를 확인하세요"),
  color = s.regex(/^#[a-f0-9]{6}$/i);
const theme = z.object({
  bg: color,
  primary: color.default("#FCEE09"),
  pink: color,
  cyan: color,
  text: color,
  glow: z.number().min(0).max(2),
  gap: z.number().min(0).max(60),
  space: z.number().min(10).max(100),
  animation: f,
  grid: f,
  scan: f,
  button: z.enum(["cut", "square"]),
});
const hero = z.object({
  visible: f,
  eyebrow: s,
  top: s,
  bottom: s,
  primary: s,
  secondary: s,
  primaryHref: href,
  secondaryHref: href,
  desktop: asset,
  mobile: asset,
  poster: asset,
  darkness: z.number().min(0).max(100),
  position: s.regex(/^(left|center|right) (top|center|bottom)$/),
  align: z.enum(["left", "center", "right"]),
});
const settings = z.object({
  site_name: title,
  logo_text: title,
  logo_path: asset,
  favicon_path: asset,
  site_description: s,
  seo_title: s,
  seo_description: s,
  og_image_path: asset,
  footer_text: s,
  copyright: s,
  theme_settings: theme,
  hero_settings: hero,
  revision: z.number().int(),
});
const about = z.object({
  display_name: s,
  job_title: s,
  profile_image_path: asset,
  introduction: s,
  specialties: s.array(),
  experiences: s.array(),
  skills: s.array(),
  tools: s.array(),
});
const nav = z.object({
  id,
  label: title,
  href,
  is_visible: f,
  open_new_tab: f,
});
const contact = z.object({
  id,
  label: title,
  value: title,
  href: s.refine(contactLink, "연락처 링크를 확인하세요"),
  type: s,
  is_visible: f,
});
const gallery = z.object({
  id,
  image_path: asset.refine(Boolean),
  title: s,
  description: s,
  is_visible: f,
});
const project = z.object({
  id,
  title,
  slug: s.regex(
    /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
    "영문 소문자, 숫자, 하이픈을 입력하세요",
  ),
  short_description: s,
  description: s,
  purpose: s,
  features: s.array(),
  development_period: s,
  role: s,
  technologies: s.array(),
  process: s,
  cover_path: asset,
  external_url: url,
  github_url: url,
  layout_type: z.enum(["auto", "1", "2", "3", "slide"]),
  status: z.enum(["draft", "published", "private"]),
  is_featured: f,
  show_detail_button: f,
  sample: f,
  updated_at: s.optional(),
});
const media = z
  .object({
    id,
    project_id: id,
    media_type: z.enum(["image", "youtube", "video"]),
    file_path: asset,
    external_url: url,
    youtube_id: s,
    thumbnail_path: asset,
    title: s,
    description: s,
    alt_text: s,
    aspect_ratio: z.enum(["16/9", "4/3", "1/1", "3/2", "21/9"]),
    object_fit: z.enum(["cover", "contain"]),
    is_visible: f,
  })
  .refine(
    (m) =>
      m.media_type === "youtube"
        ? !!m.youtube_id && youtube(m.external_url) === m.youtube_id
        : !!(m.file_path || m.external_url),
    "미디어 원본 또는 YouTube 주소를 확인하세요",
  );
export const schema = z
  .object({
    settings,
    about,
    projects: project.array(),
    media: media.array(),
    navigation: nav.array(),
    contacts: contact.array(),
    gallery: gallery.array(),
    usage: z.number().optional(),
  })
  .superRefine((v, ctx) => {
    const ids = new Set(v.projects.map((p) => p.id));
    if (v.media.some((m) => !ids.has(m.project_id)))
      ctx.addIssue({ code: "custom", message: "소속 프로젝트를 확인하세요" });
    if (new Set(v.projects.map((p) => p.slug)).size !== v.projects.length)
      ctx.addIssue({ code: "custom", message: "이미 사용 중인 슬러그입니다" });
  });
export type Site = z.infer<typeof schema>;
export type Project = Site["projects"][number];
export type Media = Site["media"][number];
export function newProject(): Project {
  const id = crypto.randomUUID();
  return {
    id,
    title: "",
    slug: "project-" + id.slice(0, 8),
    short_description: "",
    description: "",
    purpose: "",
    features: [],
    development_period: "",
    role: "",
    technologies: [],
    process: "",
    cover_path: "",
    external_url: "",
    github_url: "",
    layout_type: "auto",
    status: "draft",
    is_featured: false,
    show_detail_button: true,
    sample: false,
  };
}
export function newMedia(
  project_id: string,
  media_type: Media["media_type"],
): Media {
  return {
    id: crypto.randomUUID(),
    project_id,
    media_type,
    file_path: "",
    external_url: "",
    youtube_id: "",
    thumbnail_path: "",
    title: "",
    description: "",
    alt_text: "",
    aspect_ratio: "16/9",
    object_fit: "cover",
    is_visible: true,
  };
}
export function move<T>(items: T[], from: number, to: number) {
  const a = items.slice();
  a.splice(Math.max(0, Math.min(a.length - 1, to)), 0, ...a.splice(from, 1));
  return a;
}
export const num = (n: number) => String(n).padStart(2, "0");
export function files(value: unknown): string[] {
  return typeof value === "string"
    ? value.match(
        /\/files\/(?:private|public)\/[\w/-]+\.(?:jpg|jpeg|png|gif|webp|mp4|webm)/g,
      ) || []
    : value && typeof value === "object"
      ? Object.values(value).flatMap(files)
      : [];
}
export function changes(before: Site, after: Site) {
  const removed = Object.fromEntries(
    (["projects", "media", "contacts", "gallery", "navigation"] as const).map(
      (name) => {
        const ids = new Set(after[name].map((r) => r.id));
        return [
          name,
          before[name].map((r) => r.id).filter((id) => !ids.has(id)),
        ];
      },
    ),
  );
  return {
    payload: after,
    removed,
    parents: Object.fromEntries(before.media.map((m) => [m.id, m.project_id])),
  };
}
