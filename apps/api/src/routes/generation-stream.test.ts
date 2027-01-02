import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";

const status = vi.hoisted(() => ({ jobId: "synthetic-job", status: "completed", progress: 100 }));
vi.mock("../db", () => ({
  db: { select: () => ({ from: () => ({ where: () => ({ limit: () => Promise.resolve([{ userId: "owner" }]) }) }) }) },
}));
vi.mock("../services/pipeline/queue-manager", () => ({
  queueManager: { getJob: () => Promise.resolve({ projectId: "synthetic-project" }) },
}));
vi.mock("../services/pipeline/orchestrator", () => ({
  orchestrator: { getJobStatus: () => Promise.resolve(status) },
}));
vi.mock("../services/pipeline/agent-execution-tracker", () => ({ agentExecutionTracker: {} }));
vi.mock("../services/pipeline/agent-scheduler", () => ({ agentScheduler: {} }));
vi.mock("../lib/auth/neon-auth", () => ({ verifyNeonAuthToken: vi.fn() }));

import generationRoutes from "./generation";

describe("generation event stream", () => {
  it("uses bearer auth, preserves CORS for browser streaming, and ends already-completed jobs", async () => {
    const server = Fastify();
    await server.register(cors, { origin: "https://synthetic-web.example" });
    await server.register(jwt, { secret: "synthetic-test-secret-only" });
    await server.register(generationRoutes);
    try {
      const url = "/generation/synthetic-job/progress";
      const base = { origin: "https://synthetic-web.example" };
      const owner = server.jwt.sign({ sub: "owner" });
      const other = server.jwt.sign({ sub: "other" });
      const denied = await server.inject({ method: "GET", url, headers: base });
      expect(denied.statusCode).toBe(401);
      expect((await server.inject({ method: "GET", url, headers: { ...base, authorization: `Bearer ${other}` } })).statusCode).toBe(403);
      const result = await server.inject({ method: "GET", url, headers: { ...base, authorization: `Bearer ${owner}` } });
      expect(result.statusCode).toBe(200);
      expect(result.headers["access-control-allow-origin"]).toBe(base.origin);
      expect(result.headers["content-type"]).toContain("text/event-stream");
      expect(result.headers["cache-control"]).toBe("private, no-store");
      expect(result.body).toBe(`data: ${JSON.stringify(status)}\n\n`);
    } finally {
      await server.close();
    }
  });
});
