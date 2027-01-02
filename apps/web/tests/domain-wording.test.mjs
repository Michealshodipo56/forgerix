import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";

test("registry not-found is distinguished from registrar eligibility", async () => {
  for (const path of ["../src/app/(dashboard)/dashboard/domains/page.tsx", "../src/components/domains/MatchedDomains.tsx"]) {
    const source = await readFile(new URL(path, import.meta.url), "utf8");
    assert.match(source, /Unregistered/);
    assert.match(source, /reserved or restricted/);
    assert.doesNotMatch(source, /confirmed available right now|\.com confirmed available/);
  }
});
