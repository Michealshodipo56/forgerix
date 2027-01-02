import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import { registerTestJwt, signTestJwt } from "../test/test-auth";

const resolveModelSelection = vi.hoisted(() => vi.fn());
vi.mock("../services/ai/unified-catalog", () => ({ resolveModelSelection }));
import promptsRoutes from "./prompts";
import namingRoutes from "./naming";

describe("Zod 4 public error contract", () => {
  it("rejects malformed prompt and naming payloads with the existing details array and no inference", async () => {
    const app = Fastify();
    registerTestJwt(app);
    await app.register(promptsRoutes);
    await app.register(namingRoutes);
    const headers = { authorization: `Bearer ${await signTestJwt("qa-user")}` };
    try {
      const prompt = await app.inject({ method: "POST", url: "/prompts/enhance", payload: { prompt: "   " }, headers });
      expect(prompt.statusCode).toBe(400);
      expect(prompt.json()).toMatchObject({ success: false, error: "Validation error", details: [{ path: ["prompt"], message: "prompt cannot be empty" }] });
      const name = await app.inject({ method: "POST", url: "/naming/suggest", payload: { idea: "short", candidateCount: 99 }, headers });
      expect(name.statusCode).toBe(400);
      expect(name.json()).toMatchObject({ success: false, error: "idea must be at least 10 characters", details: [{ path: ["idea"], message: "idea must be at least 10 characters" }, { path: ["candidateCount"], message: expect.any(String) as unknown }] });
      expect(resolveModelSelection).not.toHaveBeenCalled();
    } finally {
      await app.close();
    }
  });
});
