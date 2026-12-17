import { createClient } from "@supabase/supabase-js";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import { unstable_cache } from "next/cache";
import { prefix, schema } from "./model";
import example from "./preview.json";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!;
export async function session() {
  const jar = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll: () => jar.getAll(),
      setAll(list) {
        try {
          for (const { name, value, options } of list)
            jar.set(name, value, options);
        } catch {
          /* The proxy handles refresh on Server Component requests. */
        }
      },
    },
  });
}
export const admin = cache(async () => {
  if (!url || !key) return null;
  const db = await session();
  const {
    data: { user },
  } = await db.auth.getUser();
  if (!user) return null;
  const { data } = await db.rpc(prefix + "is_admin");
  return data === true ? db : null;
});
export async function snapshot(db: Awaited<ReturnType<typeof session>>) {
  const { data, error } = await db.rpc(prefix + "snapshot");
  if (error) throw new Error("포트폴리오를 불러오지 못했습니다. " + error.code);
  return schema.parse(data);
}
const live = unstable_cache(
  async () =>
    snapshot(
      createClient(url, key, {
        auth: { persistSession: false, autoRefreshToken: false },
      }),
    ),
  ["portfolio-public-v1"],
  { tags: ["portfolio"], revalidate: 60 },
);
export const visit = cache(async () => {
  const local = process.env.NODE_ENV === "development";
  const site =
    url && key
      ? await live()
      : schema.parse({ ...example, projects: [], media: [] });
  if (
    local &&
    process.env.SHOW_LOCAL_SAMPLES !== "false" &&
    !site.projects.length
  ) {
    const sample = schema.parse(example);
    return {
      ...site,
      projects: sample.projects,
      media: sample.media,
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
  }
  return site;
});
