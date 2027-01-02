import { registerTestJwt, signTestJwt } from "../test/test-auth";
import Fastify, { type FastifyInstance } from "fastify";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const database = vi.hoisted(() => ({ select: vi.fn(), selectDistinctOn: vi.fn(), update: vi.fn(), set: vi.fn() }));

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
    registerTestJwt(app);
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
      headers: { authorization: `Bearer ${await signTestJwt("owner")}` },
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
      headers: { authorization: `Bearer ${await signTestJwt("owner")}` },
    });
    expect(reply.statusCode).toBe(200);
    expect(database.selectDistinctOn).not.toHaveBeenCalled();
  });

  it("PATCH title alone does not overwrite omitted visibility, stack or scale defaults", async () => {
    database.select.mockReturnValue({ from: () => ({ where: () => ({ limit: () => Promise.resolve([{ userId: "owner" }]) }) }) });
    database.update.mockReturnValue({ set: database.set });
    database.set.mockReturnValue({ where: () => ({ returning: () => Promise.resolve([{ id: "private-project", title: "Renamed", scaleTarget: "large", isPublic: true }]) }) });
    const reply = await app.inject({ method: "PATCH", url: "/projects/private-project", payload: { title: "Renamed" }, headers: { authorization: `Bearer ${await signTestJwt("owner")}` } });
    expect(reply.statusCode).toBe(200);
    expect(database.set).toHaveBeenCalledWith({ title: "Renamed", updatedAt: expect.any(Date) as unknown });
    expect(reply.json()).toEqual({ project: { id: "private-project", title: "Renamed", scaleTarget: "large", isPublic: true } });
  });

  it("PATCH validates explicit scale, visibility, and technology fields without adopting POST defaults", async () => {
    database.select.mockReturnValue({ from: () => ({ where: () => ({ limit: () => Promise.resolve([{ userId: "owner" }]) }) }) });
    database.update.mockReturnValue({ set: database.set });
    database.set.mockReturnValue({ where: () => ({ returning: () => Promise.resolve([{ id: "private-project" }]) }) });
    const headers = { authorization: `Bearer ${await signTestJwt("owner")}` };
    const valid = await app.inject({ method: "PATCH", url: "/projects/private-project", payload: { scaleTarget: "small", isPublic: false, techPreferences: { language: "TypeScript" } }, headers });
    expect(valid.statusCode).toBe(200);
    expect(database.set).toHaveBeenCalledWith({ scaleTarget: "small", isPublic: false, techPreferences: { language: "TypeScript" }, updatedAt: expect.any(Date) as unknown });
    database.set.mockClear();
    const invalid = await app.inject({ method: "PATCH", url: "/projects/private-project", payload: { scaleTarget: "unknown", isPublic: "true" }, headers });
    expect(invalid.statusCode).toBe(400);
    expect(database.set).not.toHaveBeenCalled();
  });

});
