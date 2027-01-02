import { PDFParse } from "pdf-parse";
import { describe, expect, it } from "vitest";

import { renderProjectPdf, renderDocumentPdf, MAX_PDF_SOURCE_BYTES } from "./pdf-renderer";
import type { ProjectExportData } from "./types";

const now = "2027-01-02T01:00:00.000Z";

function project(content: string): ProjectExportData {
  return {
    project: {
      id: "synthetic-project", title: "Forgerix QA — Café", description: "Design a library checkout tool.",
      techPreferences: { language: "TypeScript" }, scaleTarget: "small", createdAt: now, updatedAt: now,
    },
    documents: [{ id: "doc", title: "Synthetic PRD", type: "prd", content, createdAt: now }],
    metadata: { exportedAt: now, exportedBy: "test", version: "1", format: "pdf" },
  };
}

async function parsePdf(data: Buffer) {
  expect(data.subarray(0, 5).toString()).toBe("%PDF-");
  const parser = new PDFParse({ data: Uint8Array.from(data) });
  try {
    return await parser.getText();
  } finally {
    await parser.destroy();
  }
}

describe("browser-free PDF rendering", () => {
  it("renders a single saved document without project summary or repeated cover", async () => {
    const data = project("# Synthetic PRD\n\nOnly this document. ₦20,000.");
    const result = await parsePdf(await renderDocumentPdf(data.documents[0]));
    expect(result.text).toContain("Only this document.");
    expect(result.text).toContain("₦20,000");
    expect(result.text).not.toContain("Design a library checkout tool.");
    expect(result.text.match(/Synthetic PRD/g)).toHaveLength(1);
  }, 20_000);

  it("creates a real readable Unicode PDF with headings, lists, code, tables and literal source references", async () => {
    const markdown = [
      "# Requirements", "",
      "Budget: ₦20,000 — résumé, café, α, and a successful check ✅.", "",
      "- Catalog books", "- Create loans", "  - Track returns", "",
      "1. Validate user", "2. Persist checkout", "",
      "```typescript", "const checkout = { book: '42' };", "```", "",
      "| Feature | Status |", "| --- | --- |", "| Renewals | Planned |", "",
      "[Reference](https://example.invalid/reference)", "",
      "![Cover](https://example.invalid/image)", "",
      "<script>literal source</script>",
    ].join("\n");
    const result = await parsePdf(await renderProjectPdf(project(markdown), { format: "pdf", theme: "dark", paperSize: "Letter" }));
    for (const value of ["Forgerix QA", "Café", "Requirements", "₦20,000", "résumé", "α", "✅", "Catalog books", "Track returns", "Validate user", "checkout", "Renewals", "Planned", "https://example.invalid/reference", "<script>literal source</script>"]) {
      expect(result.text).toContain(value);
    }
    expect(result.total).toBeGreaterThanOrEqual(1);
  }, 20_000);

  it("paginates long documents and keeps the final rows and code content", async () => {
    const paragraphs = Array.from({ length: 75 }, (_, index) =>
      `## Section ${index + 1}\n\n${"Long descriptive acceptance criteria. ".repeat(12)}`).join("\n\n");
    const data = project(paragraphs + "\n\n| Item | Acceptance |\n| --- | --- |\n" +
      Array.from({ length: 45 }, (_, index) => `| Row ${index + 1} | Success condition ${index + 1} |`).join("\n") +
      "\n\n```\nconst finalMarker = true;\n```");
    const result = await parsePdf(await renderProjectPdf(data, { format: "pdf", includeMeta: false, margins: { top: "0.8in" } }));
    expect(result.total).toBeGreaterThan(4);
    expect(result.text).toContain("Section 75");
    expect(result.text).toContain("Row 45");
    expect(result.text).toContain("Success condition 45");
    expect(result.text).toContain("finalMarker");
    expect(result.text).not.toContain("Technical preferences");
  }, 40_000);

  it("fails explicitly instead of returning truncated or missing-glyph content", async () => {
    await expect(renderProjectPdf(project("x".repeat(MAX_PDF_SOURCE_BYTES + 1)), { format: "pdf" })).rejects.toThrow("too large");
    await expect(renderProjectPdf(project("Unsupported " + String.fromCodePoint(0x10ffff)), { format: "pdf" })).rejects.toThrow("cannot represent U+10FFFF");
    await expect(renderProjectPdf(project("Invalid margin"), { format: "pdf", margins: { left: "20in" } })).rejects.toThrow("between 28 and 110");
    const next = await parsePdf(await renderProjectPdf(project("Not truncated"), { format: "pdf" }));
    expect(next.text).toContain("Not truncated");
  }, 20_000);
});
