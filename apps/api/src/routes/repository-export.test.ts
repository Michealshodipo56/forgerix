import { PgDialect } from "drizzle-orm/pg-core";
import Fastify, { type FastifyInstance, type FastifyRequest } from "fastify";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { documents, projects, repositoryCredentials } from "../db/schema";
import { exportToRepository } from "../services/repository-export";

import repositoryExportRoutes from "./repository-export";

const mockDb = vi.hoisted(() => ({ select: vi.fn(), delete: vi.fn(), insert: vi.fn() }));
vi.mock("../db", () => ({ db: mockDb }));
vi.mock("../services/repository-export", async (importOriginal) => ({
  ...await importOriginal<object>(),
  exportToRepository: vi.fn(),
}));

describe("repository export credentials", () => {
  let server: FastifyInstance;
  const tokens = new Map<string, string>();
  const account = (sub: string) => ({ authorization: `Bearer ${sub}` });
  const param = "project-fixture";
  const token = "github_pat_synthetic_test";
  const path = `/api/v1/projects/${param}/export/repository`;
  const payload = { provider: "github", repositoryName: "repo" };
  const dialect = new PgDialect();

  beforeEach(async () => {
    tokens.clear();
    vi.clearAllMocks();
    vi.stubEnv("REPOSITORY_TOKEN_ENCRYPTION_KEY", "48".repeat(32));
    mockDb.select.mockImplementation(() => ({
      from: (table: unknown) => ({
        where: (where: Parameters<PgDialect["sqlToQuery"]>[0]) => {
          const [first, second] = dialect.sqlToQuery(where).params;
          if (table === projects) {
            return { limit: () => first === param && second === "alice" ? [{ id: param, title: "Test", description: "Sample" }] : [] };
          }
          if (table === documents) return { orderBy: () => [] };
          if (table !== repositoryCredentials) throw new Error("Unexpected table");
          if (typeof first !== "string" || typeof second !== "string") throw new Error("Expected scoped token params");
          const ciphertext = tokens.get(`${first}:${second}`);
          return { limit: () => ciphertext ? [{ provider: second, ciphertext }] : [] };
        },
      }),
    }));
    mockDb.insert.mockImplementation(() => ({
      values: (value: { userId: string; provider: string; ciphertext: string }) => ({
        onConflictDoUpdate: () => { tokens.set(`${value.userId}:${value.provider}`, value.ciphertext); },
      }),
    }));
    mockDb.delete.mockImplementation(() => ({
      where: (where: Parameters<PgDialect["sqlToQuery"]>[0]) => {
        const [userId, provider] = dialect.sqlToQuery(where).params;
        if (typeof userId !== "string") throw new Error("Expected token owner");
        if (typeof provider === "string") tokens.delete(`${userId}:${provider}`);
        else for (const key of tokens.keys()) if (key.startsWith(`${userId}:`)) tokens.delete(key);
      },
    }));
    vi.mocked(exportToRepository).mockResolvedValue({
      provider: "github", repositoryName: "repo", repositoryUrl: "https://github.com/alice/repo", fullName: "alice/repo", filesCreated: 2,
    });
    server = Fastify();
    server.decorateRequest("jwtVerify", async function (this: FastifyRequest) {
      const sub = this.headers.authorization?.replace("Bearer ", "");
      if (!sub) throw new Error("No session");
      const user = { sub };
      this.user = user;
      await Promise.resolve();
      return user;
    });
    await server.register(repositoryExportRoutes, { prefix: "/api/v1" });
  });

  afterEach(async () => {
    await server.close();
    vi.unstubAllEnvs();
  });

  it("saves on the first export, reuses it on the next, and never exposes the token", async () => {
    const first = await server.inject({ method: "POST", url: path, headers: account("alice"), payload: { ...payload, accessToken: token, rememberToken: true } });
    expect(first.statusCode).toBe(201);
    expect(first.json<{ data: { credentialSaved: boolean } }>().data.credentialSaved).toBe(true);
    expect(first.body).not.toContain(token);
    expect(tokens.get("alice:github")).toMatch(/^v1\./);
    const next = await server.inject({ method: "POST", url: path, headers: account("alice"), payload: { ...payload, repositoryName: "second" } });
    expect(next.statusCode).toBe(201);
    expect(exportToRepository).toHaveBeenLastCalledWith(expect.objectContaining({ accessToken: token, repositoryName: "second" }));
    const status = await server.inject({ url: "/api/v1/repository-credentials/github", headers: account("alice") });
    expect(status.json()).toEqual({ success: true, data: { available: true, saved: true } });
    expect(status.headers["cache-control"]).toBe("private, no-store");
    const other = await server.inject({ url: "/api/v1/repository-credentials/github", headers: account("bob") });
    expect(other.json<{ data: { saved: boolean } }>().data.saved).toBe(false);
    expect((await server.inject({ method: "POST", url: path, headers: account("bob"), payload })).statusCode).toBe(404);
    await server.inject({ method: "DELETE", url: "/api/v1/repository-credentials/github", headers: account("bob") });
    expect(tokens.has("alice:github")).toBe(true);
    await server.inject({ method: "DELETE", url: "/api/v1/repository-credentials/github", headers: account("alice") });
    expect(tokens.size).toBe(0);
    expect((await server.inject({ method: "POST", url: path, headers: account("alice"), payload })).statusCode).toBe(400);
  });

  it("requires authentication and refuses to save without an encryption key", async () => {
    expect((await server.inject({ url: "/api/v1/repository-credentials/github" })).statusCode).toBe(401);
    vi.stubEnv("REPOSITORY_TOKEN_ENCRYPTION_KEY", "");
    expect((await server.inject({ method: "POST", url: path, headers: account("alice"), payload: { ...payload, accessToken: token, rememberToken: true } })).statusCode).toBe(503);
    expect((await server.inject({ method: "POST", url: path, headers: account("alice"), payload: { ...payload, accessToken: token } })).statusCode).toBe(201);
    expect(tokens.size).toBe(0);
  });
});
