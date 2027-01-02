import Fastify from "fastify";
import { describe, expect, it } from "vitest";

import shareRoutes from "./share";

describe("disabled public sharing routes", () => {
  it("does not expose project metadata, accept passwords, or create public links", async () => {
    const server = Fastify();
    await server.register(shareRoutes);
    try {
      for (const [method, url] of [
        ["GET", "/projects/test/share"],
        ["POST", "/projects/test/share"],
        ["PATCH", "/share/test"],
        ["DELETE", "/share/test"],
        ["GET", "/share/test/analytics"],
        ["GET", "/public/share/test/info"],
        ["POST", "/public/share/test/access"],
        ["GET", "/public/share/test/project"],
      ] as const) {
        const response = await server.inject({ method, url });
        expect(response.statusCode).toBe(410);
        expect(response.headers["cache-control"]).toBe("no-store");
        expect(response.json()).toEqual({
          success: false,
          error: "Public project links are unavailable. Share documents as a file instead.",
        });
      }
    } finally {
      await server.close();
    }
  });
});
