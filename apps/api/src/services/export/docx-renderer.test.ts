import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import { renderDocumentDocx, renderDocumentWordZip } from "./docx-renderer";

describe("editable Word document rendering", () => {
  it("creates valid OOXML with headings, tables, formatting, lists, code and escaped untrusted text", async () => {
    const markdown = '# Project Plan\n\n## Requirements\n\nBudget ₦20,000 — café ✅. **Bold text** and *italic*.\n\n1. First operation\n2. Second operation\n   - Nested case\n\n| Item | Status |\n| --- | --- |\n| API | Ready |\n\n```ts\nconst value = 42;\n```\n\n<script>literal markup</script>\n\n[Source](https://example.invalid/reference)';
    const buffer = await renderDocumentDocx("Project Plan", markdown);
    expect(buffer.subarray(0, 2).toString()).toBe("PK");
    const zip = await JSZip.loadAsync(buffer, { checkCRC32: true });
    for (const part of ["[Content_Types].xml", "_rels/.rels", "word/document.xml", "word/styles.xml", "word/_rels/document.xml.rels"]) expect(zip.file(part)).not.toBeNull();
    const xml = await zip.file("word/document.xml")!.async("string");
    for (const text of ["Project Plan", "Requirements", "Budget ₦20,000", "café ✅", "Bold text", "italic", "First operation", "Second operation", "Nested case", "Item", "Ready", "const value = 42;", "&lt;script&gt;literal markup&lt;/script&gt;", "https://example.invalid/reference"]) expect(xml).toContain(text);
    expect(xml).toContain('<w:pStyle w:val="Heading1"/>');
    expect(xml).toContain('<w:pStyle w:val="Heading2"/>');
    expect(xml).toContain("<w:tbl>");
    expect(xml).toContain("<w:b/>");
    expect(xml).not.toContain("<script>");
    expect(xml).not.toContain("# Project Plan");
  });
  it("bundles editable documents, preserves unique entries and escapes markup only once", async () => {
    const buffer = await renderDocumentWordZip([{title: "Plan", content: "# Plan\n\nA & B `'x' &amp;`"}, {title: "Plan", content: "# Second"}]);
    const zip = await JSZip.loadAsync(buffer, { checkCRC32: true });
    expect(Object.keys(zip.files)).toEqual(["Plan.docx", "Plan-2.docx"]);
    const doc = await JSZip.loadAsync(await zip.file("Plan.docx")!.async("nodebuffer"));
    const xml = await doc.file("word/document.xml")!.async("string");
    expect(xml).toContain("A &amp; B");
    expect(xml).toContain("&apos;x&apos; &amp;amp;");
    expect(xml).not.toContain("A &amp;amp; B");
  });
  it("rejects excessive or invalid source rather than emitting a broken Word file", async () => {
    await expect(renderDocumentDocx("Large", "x".repeat(750001))).rejects.toThrow("too large");
    await expect(renderDocumentDocx("Invalid", "bad\u0001source")).rejects.toThrow("cannot represent");
  });
});
