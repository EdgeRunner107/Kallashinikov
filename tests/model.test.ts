import test from "node:test";
import assert from "node:assert/strict";
import {
  youtube,
  schema,
  move,
  link,
  validAsset,
  https,
  files,
} from "../lib/model";
import sample from "../lib/preview.json";
test("YouTube URL variants and rejection of look-alike domains", () => {
  const id = "abcdefghijk";
  for (const s of [
    "www.youtube.com/watch?v=",
    "youtu.be/",
    "youtube.com/shorts/",
    "youtube.com/embed/",
    "www.youtube-nocookie.com/embed/",
  ])
    assert.equal(youtube("https://" + s + id), id);
  assert.equal(youtube("https://youtube.com.evil.com/watch?v=" + id), "");
  assert.equal(youtube("https://youtu.be/no"), "");
});
test("draft samples, mixed media, ordering, references and safe links", () => {
  const site = schema.parse(sample);
  assert.equal(site.projects.length, 5);
  assert.ok(site.projects.every((x) => x.sample && x.status === "draft"));
  const a = site.media.map((x) => x.id);
  assert.equal(move(a, 0, 5)[5], a[0]);
  assert.equal(move(a, 9, -5)[0], a[9]);
  assert.equal(move(a, 0, 999)[9], a[0]);
  for (const s of [
    "javascript:alert(1)",
    "//evil.test",
    "http://evil.test",
    "/\\evil.test",
    "data:text/html,hello",
    "https://a:b@evil.test",
  ]) {
    assert.ok(!link(s));
    assert.ok(!validAsset(s));
  }
  assert.ok(https("https://example.com/file.webp"));
  const path = "/files/private/gallery/" + crypto.randomUUID() + ".webp";
  assert.ok(validAsset(path));
  assert.deepEqual(files({ nested: [path, "/samples/chart.mp4"] }), [path]);
});
