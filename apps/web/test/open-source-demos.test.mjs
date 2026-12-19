import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import test from "node:test";

const catalog = JSON.parse(await readFile(new URL("../src/lib/open-source-demos.json", import.meta.url), "utf8"));
test("showcase contains 7–10 unique independent repositories, pinned public evidence and labeled example commentary data", () => {
  assert.ok(catalog.projects.length >= 7 && catalog.projects.length <= 10);
  for (const key of ["id", "repo"]) assert.equal(new Set(catalog.projects.map(p => p[key])).size, catalog.projects.length);
  for (const project of catalog.projects) {
    assert.match(project.repo, /^[\w.-]+\/[\w.-]+$/);
    assert.match(project.commitSha, /^[a-f0-9]{40}$/);
    assert.equal(project.commitUrl, `https://github.com/${project.repo}/commit/${project.commitSha}`);
    assert.ok(project.stars > 10000);
    assert.ok(project.license && project.review.observed && project.review.positive && project.review.unknown);
    assert.ok(project.review.files.length > 0 && project.review.files.every(f => f && !f.startsWith("/")));
    assert.ok(Date.parse(project.commitDate) <= Date.parse(project.pushedAt));
    assert.ok(!("fundingTargetWei" in project) && !("escrow" in project));
  }
});
