import test from "node:test";
import assert from "node:assert/strict";
import { newMedia, newProject, schema, type Project } from "../lib/model";
import { publicProjects } from "../lib/public-projects";
import example from "../lib/preview.json";

const samples = schema.parse(example);

test("a title-only publication appears alongside samples without leaking other rows", () => {
  const published: Project = {
    ...newProject(),
    title: "TEST",
    status: "published",
  };
  const draft = { ...newProject(), title: "Unfinished" };
  const hidden: Project = {
    ...newProject(),
    title: "Hidden",
    status: "private",
  };
  const site = {
    ...samples,
    projects: [draft, published, hidden],
    media: [
      newMedia(draft.id, "image"),
      newMedia(hidden.id, "video"),
      { ...newMedia(published.id, "image"), is_visible: false },
    ],
  };
  const result = publicProjects(site, samples);
  assert.deepEqual(result.projects, [published, ...samples.projects]);
  assert.deepEqual(result.media, samples.media);
  assert.deepEqual(publicProjects(site).projects, [published]);
  assert.deepEqual(publicProjects(site).media, []);
  assert.equal(site.projects.length, 3);
});

test("published projects override examples by original ID or slug and keep CMS order", () => {
  const [first, second, ...remaining] = samples.projects;
  const byId: Project = {
    ...newProject(),
    id: first.id,
    title: "New URL",
    status: "published",
  };
  const bySlug: Project = {
    ...newProject(),
    slug: second.slug,
    title: "New ID",
    status: "published",
  };
  const media = {
    ...newMedia(byId.id, "image"),
    file_path: "https://example.com/new.webp",
  };
  const site = { ...samples, projects: [bySlug, byId], media: [media] };
  const result = publicProjects(site, samples);
  assert.deepEqual(result.projects, [bySlug, byId, ...remaining]);
  assert.deepEqual(result.media, [
    media,
    ...samples.media.filter((m) =>
      remaining.some((p) => p.id === m.project_id),
    ),
  ]);
});
