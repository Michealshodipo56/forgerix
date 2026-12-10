import assert from "node:assert/strict";
import test from "node:test";
import JSZip from "jszip";

import { combineProjectDocuments, createMarkdownZip, downloadMarkdownZip, projectIdFromDownloadPath, projectTextFilename, projectZipFilename, shareProjectArchive, shareProjectFile, shareProjectMessage } from "../src/lib/markdownZip.ts";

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

test("shares exactly one valid ZIP and no public URL", async () => {
  const archive = await createMarkdownZip([
    { title: "PRD", content: "Requirements" },
    { title: "Architecture", content: "Design" },
  ]);
  let sent;
  const share = shareProjectArchive(archive, projectZipFilename("Sample Project"), {
    canShare: ({ files }) => files.length === 1,
    share: async (data) => { sent = data; },
  });
  assert.equal(sent.files[0].type, "application/zip");
  assert.equal(await share, "shared");
  assert.equal(sent.files[0].name, "Sample Project-documents.zip");
  assert.equal(sent.url, undefined);
  const zip = await JSZip.loadAsync(await sent.files[0].arrayBuffer(), { checkCRC32: true });
  assert.deepEqual(Object.keys(zip.files), ["PRD.md", "Architecture.md"]);
});

test("does not start a download when share is cancelled; unsupported sharing remains distinguishable", async () => {
  const archive = new Blob(["zip"], { type: "application/zip" });
  assert.equal(await shareProjectArchive(archive, "project.zip", {}), "unavailable");
  assert.equal(await shareProjectArchive(archive, "project.zip", {
    canShare: () => true,
    share: async () => { throw new DOMException("cancelled", "AbortError"); },
  }), "cancelled");
  assert.equal(await shareProjectArchive(archive, "project.zip", {
    canShare: () => false,
    share: async () => { throw new Error("Should never share rejected file types"); },
  }), "unavailable");
});

test("shares all ready content as one text attachment without downloading or publishing", async () => {
  const text = combineProjectDocuments([
    { title: "PRD", content: "# Requirements\nRésumé" },
    { title: "Architecture", content: "Design" },
    { title: "Pending", content: " " },
  ]);
  let sent;
  const target = {
    canShare: ({ files }) => files.length === 1 && files[0].type === "text/plain",
    share: async (data) => { sent = data; },
  };
  const outcome = shareProjectFile(new Blob([text], { type: "text/plain" }), projectTextFilename("Example"), target);
  assert.equal(sent.files[0].name, "Example-documents.txt");
  assert.equal(await outcome, "shared");
  assert.equal(await sent.files[0].text(), "# PRD\n\n# Requirements\nRésumé\n\n---\n\n# Architecture\n\nDesign");
  assert.equal(sent.url, undefined);
  assert.throws(() => combineProjectDocuments([]), /No generated documents/);
});

test("can share the entire text as a message if file sharing is unavailable", async () => {
  let sent;
  const outcome = await shareProjectMessage("Project", "All project content", {
    share: async (data) => { sent = data; },
  });
  assert.equal(outcome, "shared");
  assert.deepEqual(sent, { title: "Project", text: "All project content" });
  assert.equal(await shareProjectMessage("Project", "Contents", {
    share: async () => { throw new DOMException("cancelled", "AbortError"); },
  }), "cancelled");
});

test("header download uses the project detail route, not list or new-project routes", () => {
  assert.equal(projectIdFromDownloadPath("/dashboard/projects/123"), "123");
  assert.equal(projectIdFromDownloadPath("/dashboard/projects/123/"), "123");
  assert.equal(projectIdFromDownloadPath("/dashboard/projects/new"), null);
  assert.equal(projectIdFromDownloadPath("/dashboard/projects"), null);
  assert.equal(projectIdFromDownloadPath("/dashboard"), null);
  assert.equal(projectIdFromDownloadPath("/dashboard/projects/123/other"), null);
});
