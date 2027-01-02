import { expect, it } from "vitest";
import { ExportService } from "./export-service";

it("renders static PDF HTML without executable raw HTML or external resource links", () => {
  const exportService = new ExportService();
  const now = new Date().toISOString();
  const html = exportService["generateHtmlForPdf"]({
    project: { id: "project", title: "<script>alert(1)</script>", description: "<img src='https://example.invalid/private'>",
      techPreferences: {}, scaleTarget: "small", createdAt: now, updatedAt: now },
    documents: [{ id: "doc", title: "QA", type: "prd", createdAt: now,
      content: "# Plan\n\n<img src='https://example.invalid/private'>\n\n![alt](https://example.invalid/image)\n\n[click](javascript:alert(1))" }],
    metadata: { exportedAt: now, exportedBy: "test", version: "1", format: "pdf" },
  }, { format: "pdf" });
  expect(html).toContain("&lt;script&gt;");
  expect(html).not.toContain("<script>");
  expect(html).not.toContain("<img");
  expect(html).not.toContain("href=\"javascript:");
  expect(html).toContain("default-src 'none'");
});
