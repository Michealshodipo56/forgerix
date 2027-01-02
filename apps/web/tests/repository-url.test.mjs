import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { safeRepositoryUrl } from "../src/lib/api/repository-url.ts";

test("only the chosen provider's HTTPS repository links are accepted", () => {
  assert.equal(safeRepositoryUrl("https://github.com/fixture-owner/private-repo", "github"), "https://github.com/fixture-owner/private-repo");
  assert.equal(safeRepositoryUrl("https://gitlab.com/group/subgroup/private-repo", "gitlab"), "https://gitlab.com/group/subgroup/private-repo");
  for (const invalid of ["javascript:alert(1)", "http://github.com/a/b", "https://github.com.evil.invalid/a/b", "https://evil.invalid/a/b", "https://github.com@evil.invalid/a/b", "https://github.com/a/b?token=secret", "https://github.com", "https://gitlab.com/a/b"]) {
    assert.equal(safeRepositoryUrl(invalid,"github"),null);
  }
});

test("partial upload has an explicit recovery link and no duplicate-create prompt", async () => {
  const source = await readFile(new URL("../src/components/export/RepositoryExportDialog.tsx", import.meta.url),"utf8");
  assert.match(source,/Repository created, upload incomplete/);
  assert.match(source,/instead of creating it again/);
  assert.match(source,/href=\{partialUrl\}/);
  assert.match(source,/Repository creation not confirmed/);
});
