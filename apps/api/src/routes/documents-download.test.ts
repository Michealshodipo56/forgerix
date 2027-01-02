import Fastify from "fastify";
import JSZip from "jszip";
import { describe, expect, it, vi } from "vitest";
import { registerTestJwt, signTestJwt } from "../test/test-auth";
const database = vi.hoisted(() => ({ select: vi.fn() }));
const store = vi.hoisted(() => ({ getDocument: vi.fn(), getDocumentsForProject: vi.fn() }));
vi.mock("../db", () => ({ db: database }));
vi.mock("../services/documents", () => ({ documentStore: store }));
import documentRoutes from "./documents";

describe("download exact saved document without inference", () => {
  it("authenticates, denies other accounts and returns real PDF, Word and source for the owner", async () => {
    const app = Fastify(); registerTestJwt(app); await app.register(documentRoutes);
    const content = "# Sample plan\n\n## Scope\n\nA saved document — ₦20,000 and café.\n\n| Task | Status |\n| --- | --- |\n| API | Ready |";
    store.getDocument.mockResolvedValue({ id: "doc", projectId: "project", title: "Sample plan", content, documentType: "prd", createdAt: new Date() });
    database.select.mockReturnValue({ from: () => ({ where: () => ({ limit: () => Promise.resolve([{ userId: "owner" }]) }) }) });
    try {
      const owner = { authorization: `Bearer ${await signTestJwt("owner")}` };
      const other = { authorization: `Bearer ${await signTestJwt("other")}` };
      const url = "/documents/doc/download";
      expect((await app.inject({ url })).statusCode).toBe(401);
      expect((await app.inject({ url, headers: other })).statusCode).toBe(403);
      expect((await app.inject({ url: url+"?format=unrecognized", headers: owner })).statusCode).toBe(400);
      store.getDocumentsForProject.mockResolvedValue([{ title: "Sample plan", content, isActive: true }, { title: "Old plan", content: "old", isActive: false }, { title: "Empty", content: " " }]);
      const archiveUrl = "/projects/project/documents/word-archive";
      expect((await app.inject({ url: archiveUrl, headers: other })).statusCode).toBe(403);
      const archive = await app.inject({ url: archiveUrl, headers: owner });
      expect(archive.statusCode).toBe(200);
      const archiveZip = await JSZip.loadAsync(archive.rawPayload);
      expect(Object.keys(archiveZip.files)).toEqual(["Sample-plan.docx"]);
      const pdf = await app.inject({ url: url+"?format=pdf", headers: owner });
      expect(pdf.statusCode).toBe(200);
      expect(pdf.rawPayload.subarray(0,5).toString()).toBe("%PDF-");
      expect(pdf.headers["content-disposition"]).toBe('attachment; filename="Sample-plan.pdf"');
      const docx = await app.inject({ url: url+"?format=docx", headers: owner });
      expect(docx.statusCode).toBe(200);
      expect(docx.headers["content-type"]).toContain("wordprocessingml.document");
      const file = await JSZip.loadAsync(docx.rawPayload, { checkCRC32: true });
      expect(await file.file("word/document.xml").async("string")).toContain("₦20,000");
      const markdown = await app.inject({ url, headers: owner });
      expect(markdown.statusCode).toBe(200); expect(markdown.body).toBe(content);
      expect(markdown.headers["content-disposition"]).toBe('attachment; filename="Sample-plan.md"');
      expect(markdown.headers["cache-control"]).toBe("private, no-store");
      store.getDocument.mockResolvedValueOnce({ id: "empty", projectId: "project", title: "Empty", content: " ", createdAt: new Date() });
      expect((await app.inject({ url: "/documents/empty/download", headers: owner })).statusCode).toBe(409);
    } finally { await app.close(); }
  }, 20_000);
});
