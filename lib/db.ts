import { createClient } from "@supabase/supabase-js";
import "server-only";
import { hasSession } from "./session";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { prefix, schema } from "./model";
import example from "./preview.json";

const samples = schema.parse(example);
const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
function connect(token: string) {
  return createClient(url, token, {
    auth: {
      persistSession: false,
      detectSessionInUrl: false,
      autoRefreshToken: false,
    },
  });
}
export const admin = cache(async () => {
  if (!(await hasSession())) return null;
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret || !url) throw Error("서버 전용 Supabase 설정을 확인하세요.");
  return connect(secret);
});
export async function snapshot(db: ReturnType<typeof connect>) {
  const { data, error } = await db.rpc(prefix + "snapshot");
  if (error) throw new Error("포트폴리오를 불러오지 못했습니다. " + error.code);
  return schema.parse(data);
}
const live = unstable_cache(
  async () => snapshot(connect(key)),
  ["portfolio-public-v2"],
  { tags: ["portfolio"], revalidate: 60 },
);
export const visit = cache(async () => {
  const site =
    url && key ? await live() : { ...samples, projects: [], media: [] };
  if (site.projects.length || process.env.SHOW_LOCAL_SAMPLES === "false")
    return site;

  // Only bundled examples can fill an empty public list. Never read CMS drafts.
  const fallback = {
    ...site,
    projects: samples.projects,
    media: samples.media,
  };
  if (process.env.NODE_ENV !== "development") return fallback;

  return {
    ...fallback,
    about: {
      ...site.about,
      skills: site.about.skills.length
        ? site.about.skills
        : [
            "React",
            "Next.js",
            "JavaScript",
            "TypeScript",
            "Python",
            "Supabase",
            "PostgreSQL",
            "Vercel",
          ],
      tools: site.about.tools.length
        ? site.about.tools
        : ["GitHub", "OBS", "Broadcast Automation"],
    },
  };
});
