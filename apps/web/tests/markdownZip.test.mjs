import assert from "node:assert/strict";
import test from "node:test";
import JSZip from "jszip";

import { createMarkdownZip, downloadMarkdownZip } from "../src/lib/markdownZip.ts";

test("bundles all ready Markdown files into a single valid ZIP", async () => {
  const zip = await createMarkdownZip([
    { title: "Project Analysis", content: "# Project analysis\n\nRésumé" },
    { title: "PRD.md", content: "# Product requirements" },
    { title: "Not ready", content: " " },
  ]);
  assert.equal(zip.type, "application/zip");
  const extracted = await JSZip.loadAsync(await zip.arrayBuffer(), { checkCRC32: true });
  assert.deepEqual(Object.keys(extracted.files), ["Project Analysis.md", "PRD.md"]);
  assert.equal(await extracted.file("Project Analysis.md").async("string"), "# Project analysis\n\nRésumé");
  assert.equal(await extracted.file("PRD.md").async("string"), "# Product requirements");
});

test("sanitizes archive filenames and preserves case-insensitive duplicates", async () => {
  const zip = await createMarkdownZip([
    { title: "../Plan", content: "First" },
    { title: "-plan", content: "Second" },
    { title: "NUL", content: "Third" },
  ]);
  const extracted = await JSZip.loadAsync(await zip.arrayBuffer(), { checkCRC32: true });
  assert.deepEqual(Object.keys(extracted.files), ["-Plan.md", "-plan (2).md", "_NUL.md"]);
  assert.equal(await extracted.file("-plan (2).md").async("string"), "Second");
});

test("does not download an empty archive", async () => {
  await assert.rejects(createMarkdownZip([]), /No generated documents are ready/);
});

test("starts exactly one download even when several documents are ready", async (context) => {
  const anchor = { click: context.mock.fn(), remove: context.mock.fn() };
  const createLink = context.mock.fn(() => anchor);
  const append = context.mock.fn();
  const schedule = context.mock.fn();
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: { createElement: createLink, body: { appendChild: append } },
  });
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: { setTimeout: schedule },
  });
  context.after(() => {
    delete globalThis.document;
    delete globalThis.window;
  });

  await downloadMarkdownZip("Sample Project", [
    { title: "PRD", content: "Requirements" },
    { title: "Architecture", content: "Design" },
  ]);

  assert.equal(anchor.download, "Sample Project-documents.zip");
  assert.equal(anchor.click.mock.callCount(), 1);
  assert.equal(append.mock.callCount(), 1);
  assert.equal(anchor.remove.mock.callCount(), 1);
  const revoke = schedule.mock.calls[0].arguments[0];
  revoke();
});
