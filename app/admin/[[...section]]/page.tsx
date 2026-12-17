import { admin, snapshot } from "@/lib/db";
import { redirect, notFound } from "next/navigation";
import { sections } from "@/components/admin/sections";
import { Editor, Login } from "@/components/admin/editor";
import { newProject } from "@/lib/model";
import "../admin.css";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "KALLASHINIKOV · 관리자",
  robots: { index: false, follow: false },
};
export default async function Page({
  params,
}: {
  params: Promise<{ section?: string[] }>;
}) {
  const [part = "", id, other] = (await params).section || [];
  if (part === "login") redirect("/admin");
  const db = await admin();
  if (!db) {
    if (part) redirect("/admin");
    return <Login />;
  }
  const site = await snapshot(db);
  if (
    !Object.hasOwn(sections, part) ||
    other ||
    (id && part !== "projects") ||
    (id && id !== "new" && !site.projects.some((p) => p.id === id))
  )
    notFound();
  return (
    <Editor
      key={part + id}
      site={site}
      section={part}
      id={id}
      draft={id === "new" ? newProject() : undefined}
    />
  );
}
