import { notFound } from "next/navigation";
import { visit } from "@/lib/db";
import { Portfolio } from "@/components/portfolio";
import { connection } from "next/server";
import type { Metadata } from "next";
type Props = { params: Promise<{ path?: string[] }> };
export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await connection();
  const { settings: s, projects } = await visit(),
    path = (await params).path;
  const project =
    path?.[0] === "projects" && projects.find((p) => p.slug === path[1]);
  const title = [
    project ? project.title : path?.[0]?.toUpperCase(),
    s.seo_title || s.site_name,
  ]
    .filter(Boolean)
    .join(" · ");
  const description =
    (project && project.short_description) ||
    s.seo_description ||
    s.site_description;
  const og = (project && project.cover_path) || s.og_image_path;
  return {
    title,
    description,
    icons: s.favicon_path ? { icon: s.favicon_path } : undefined,
    openGraph: { title, description, images: og ? [og] : [] },
  };
}
export default async function Page({ params }: Props) {
  await connection();
  const site = await visit();
  const path = (await params).path?.join("/") || "";
  if (
    !["", "work", "about", "contact"].includes(path) &&
    !site.projects.some((p) => path === "projects/" + p.slug)
  )
    notFound();
  return <Portfolio key={path} site={site} path={path} />;
}
