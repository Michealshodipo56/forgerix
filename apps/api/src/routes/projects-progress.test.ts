import jwt from "@fastify/jwt";
import Fastify, { type FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const database = vi.hoisted(() => ({ select: vi.fn(), selectDistinctOn: vi.fn() }));

vi.mock("../db", () => ({ db: database }));
vi.mock("../services/pipeline/orchestrator", () => ({ orchestrator: {} }));
vi.mock("../services/pipeline/queue-manager", () => ({ queueManager: {} }));

import projectRoutes from "./projects";

function returning(rows: unknown[]) {
  return {
    from: () => ({
      where: () => ({
        orderBy: () => Promise.resolve(rows),
      }),
    }),
  };
}

describe("dashboard generation progress", () => {
  let app: FastifyInstance;

  beforeEach(async () => {
    vi.resetAllMocks();
    app = Fastify();
    await app.register(jwt, { secret: "projects-progress-test" });
    await app.register(projectRoutes);
  });

  afterEach(async () => {
    await app.close();
  });

  it("returns canonical progress on the first dashboard request after login", async () => {
    database.select.mockReturnValue(returning([
      { id: "running", status: "generating" },
      { id: "done", status: "generating" },
      { id: "ordinary", status: "draft" },
    ]));
    database.selectDistinctOn.mockReturnValue(returning([
      {
        projectId: "running",
        status: "running",
        completedAgents: ["analyzer", "architecture", "api"],
        context: { enabledAgents: ["analyzer", "prd", "api"] },
      },
      {
        projectId: "done",
        status: "completed",
        completedAgents: ["analyzer"],
        context: { enabledAgents: ["analyzer"] },
      },
    ]));

    const reply = await app.inject({
      method: "GET",
      url: "/projects",
      headers: { authorization: `Bearer ${app.jwt.sign({ sub: "owner" })}` },
    });
    expect(reply.statusCode).toBe(200);
    expect(reply.json<unknown>()).toEqual({
      projects: [
        { id: "running", status: "generating", progress: 67 },
        { id: "done", status: "completed", progress: 100 },
        { id: "ordinary", status: "draft" },
      ],
    });
    expect(database.selectDistinctOn).toHaveBeenCalledTimes(1);
  });

  it("does not look up jobs for an account without an active generation", async () => {
    database.select.mockReturnValue(returning([{ id: "draft", status: "draft" }]));

    const reply = await app.inject({
      method: "GET",
      url: "/projects",
      headers: { authorization: `Bearer ${app.jwt.sign({ sub: "owner" })}` },
    });
    expect(reply.statusCode).toBe(200);
    expect(database.selectDistinctOn).not.toHaveBeenCalled();
  });
});
