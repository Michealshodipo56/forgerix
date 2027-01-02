import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { test } from "node:test";

async function json(path) {
  return JSON.parse(await readFile(new URL(path, import.meta.url), "utf8"));
}

test("root shared tooling resolves the exact same Next version as the web workspace", async () => {
  const [root, web, lock] = await Promise.all([
    json("../../../package.json"), json("../package.json"), json("../../../package-lock.json"),
  ]);
  assert.equal(root.dependencies?.next, web.dependencies.next);
  assert.equal(lock.packages["node_modules/next"]?.version, web.dependencies.next);
});

test("PDF TypeScript declarations are available to a production-only API build", async () => {
  const [api, lock] = await Promise.all([
    json("../../api/package.json"), json("../../../package-lock.json"),
  ]);
  for (const dependency of ["@types/fontkit", "@types/pdfkit", "@types/wawoff2"]) {
    assert.ok(api.dependencies[dependency], dependency + " must be present when production npm ci omits devDependencies");
    const entry = lock.packages["node_modules/" + dependency] ?? lock.packages["apps/api/node_modules/" + dependency];
    assert.ok(entry && !entry.dev, dependency + " must not be dev-only in the lockfile");
  }
});
