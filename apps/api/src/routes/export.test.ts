import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { registerTestJwt, signTestJwt } from "../test/test-auth";
import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";

const service = vi.hoisted(() => ({ downloadExport: vi.fn() }));
vi.mock("../services/export", () => ({ exportService: service }));

import exportRoutes from "./export";

describe("authenticated export downloads", () => {
  it("streams exact bytes to the owner, uses private caching and denies unauthorized users", async () => {
    const directory = await mkdtemp(join(tmpdir(), "forgerix-export-route-"));
    const file = join(directory, "synthetic.pdf");
    const content = Buffer.from("%PDF-synthetic-fixture-only");
    await writeFile(file, content);
    const app = Fastify();
    registerTestJwt(app);
    await app.register(exportRoutes);
    service.downloadExport.mockImplementation((_jobId: string, userId: string) =>
      userId === "owner" ? Promise.resolve({ filePath: file, filename: "synthetic.pdf" }) : Promise.reject(new Error("Unauthorized")));
    try {
      const url = "/exports/synthetic-id/download";
      const headers = async (sub: string) => ({ authorization: `Bearer ${await signTestJwt(sub)}` });
      expect((await app.inject({ url })).statusCode).toBe(401);
      expect((await app.inject({ url, headers: await headers("other") })).statusCode).toBe(404);
      const response = await app.inject({ url, headers: await headers("owner") });
      expect(response.statusCode).toBe(200);
      expect(response.headers["content-type"]).toContain("application/pdf");
      expect(response.headers["content-disposition"]).toBe('attachment; filename="synthetic.pdf"');
      expect(response.headers["cache-control"]).toBe("private, no-store");
      expect(response.rawPayload.equals(content)).toBe(true);
    } finally {
      await app.close();
      await rm(directory, { recursive: true, force: true });
    }
  });
});
