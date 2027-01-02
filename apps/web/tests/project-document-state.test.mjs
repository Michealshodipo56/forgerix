import assert from "node:assert/strict";
import { test } from "node:test";
import { readFile } from "node:fs/promises";
import { deriveProjectDocuments } from "../src/lib/projectDocumentState.ts";

test("draft projects have no invented document cards and loading/error are distinct", () => {
  assert.deepEqual(deriveProjectDocuments("a", [], false, false), { documents: [], phase: "empty" });
  assert.equal(deriveProjectDocuments("a", [], true, false).phase, "loading");
  assert.equal(deriveProjectDocuments("a", [], false, true).phase, "error");
});

test("all real active documents are preserved, inactive and another project's records are excluded", () => {
  const generated = Array.from({ length: 16 }, (_, i) => ({ id: `doc-${i}`, projectId: "a", isActive: true, content: `Synthetic content ${i}` }));
  const state = deriveProjectDocuments("a", [...generated, { id: "old", projectId: "a", isActive: false }, { id: "other", projectId: "b" }], false, false);
  assert.equal(state.phase, "ready");
  assert.deepEqual(state.documents, generated);
  assert.equal(deriveProjectDocuments("a", generated.slice(0, 3), false, false).documents.length, 3);
});

test("project detail never substitutes placeholders or invents completed activity for empty projects", async () => {
  const source = await readFile(new URL("../src/app/(dashboard)/dashboard/projects/[id]/page.tsx", import.meta.url), "utf8");
  assert.doesNotMatch(source, /DEFAULT_DOCUMENTS|placeholder_\$\{/);
  assert.match(source, /documentState.phase === "empty"/);
  assert.match(source, /No documents generated yet/);
  assert.match(source, /documentState.phase === "ready" && readyDocumentCount > 0 && \(\s*<li className=\{styles.activityItem\}>/);
});
