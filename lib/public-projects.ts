import type { Site } from "./model";

// Keep the CMS snapshot untouched. Only the public view includes bundled samples.
export function publicProjects(site: Site, samples?: Site): Site {
  const published = site.projects.filter(
    (p) => p.status === "published" && !p.sample,
  );
  const ids = new Set(published.map((p) => p.id));
  const slugs = new Set(published.map((p) => p.slug));
  const media = site.media.filter((m) => m.is_visible && ids.has(m.project_id));
  if (!samples) return { ...site, projects: published, media };

  // Publishing an edited sample can keep its original ID or its original URL.
  const extras = samples.projects.filter(
    (p) => p.sample && !ids.has(p.id) && !slugs.has(p.slug),
  );
  const extraIds = new Set(extras.map((p) => p.id));
  const mediaIds = new Set(media.map((m) => m.id));
  const extraMedia = samples.media.filter(
    (m) => m.is_visible && extraIds.has(m.project_id) && !mediaIds.has(m.id),
  );
  return {
    ...site,
    projects: [...published, ...extras],
    media: [...media, ...extraMedia],
  };
}
