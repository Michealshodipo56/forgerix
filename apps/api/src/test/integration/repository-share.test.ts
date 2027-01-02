import { PGlite } from "@electric-sql/pglite";
import { drizzle, type PgliteDatabase } from "drizzle-orm/pglite";
import Fastify from "fastify";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ db: undefined as PgliteDatabase<typeof import("../../db/schema")> | undefined }));
vi.mock("../../db", () => ({ get db() { return state.db; } }));
import * as schema from "../../db/schema";
import repositoryExportRoutes from "../../routes/repository-export";
import shareRoutes from "../../routes/share";
import { openRepositoryCredential } from "../../services/repository-credentials";
import { registerTestJwt, signTestJwt } from "../test-auth";

const db = new PGlite();
const app = Fastify();
const token = "github_pat_synthetic_integration_fixture_only";
const secret = "83".repeat(32);
const titles = [
  "Project Analysis", "Business Analysis", "Product Requirements Document", "User Stories", "System Architecture",
  "Database Schema", "Backend Architecture", "Frontend Architecture", "API Specification", "Security Review",
  "Scalability Analysis", "Testing Strategy", "DevOps Pipeline", "Implementation Roadmap", "AI Coding Prompts", "Validation Report",
];
const types = ["business_analysis", "business_analysis", "prd", "user_stories", "architecture", "database_schema", "backend_spec", "frontend_spec", "api_spec", "security_spec", "scalability_analysis", "testing_strategy", "devops_pipeline", "roadmap", "cursor_prompt", "business_analysis"];
const markers = titles.map((title, i) => `Synthetic private fixture ${i + 1}: ${title} café ₦20,000`);
let projectId: string;
let owner: { authorization: string };
let other: { authorization: string };
let linkIds: string[];
const shareTokens = ["synthetic-active-link-token", "synthetic-expired-link-token", "synthetic-revoked-link-token"];

type StubRequest = { pathname: string; method: string; authorization: string | null; body: Record<string, unknown>; redirect?: RequestRedirect; hasDeadline: boolean };
let requests: StubRequest[] = [];
let remoteFiles = new Map<string, string>();
let failure: "none" | "create" | "upload" | "malformed" | "network" | "public" = "none";

beforeAll(async () => {
  await db.waitReady;
  state.db = drizzle(db, { schema });
  for (const item of [schema.projectStatusEnum, schema.documentTypeEnum, schema.shareAccessEnum]) {
    await db.exec(`create type ${item.enumName} as enum (${item.enumValues.map(x => "'" + x + "'").join(",")})`);
  }
  await db.exec(`
    create table projects (
      id uuid primary key default gen_random_uuid(), user_id text not null, team_id uuid, title varchar(256) not null,
      description text not null, prompt text, tech_preferences jsonb default '{}', memory jsonb default '{}', scale_target text default 'small',
      status project_status default 'draft', generation_count integer default 0, is_public boolean default false,
      created_from_template_id uuid, created_at timestamptz default now(), updated_at timestamptz default now()
    );
    create table documents (
      id uuid primary key default gen_random_uuid(), project_id uuid references projects(id) on delete cascade,
      document_type document_type not null, version integer not null, title varchar(256) not null, content text not null,
      is_active boolean default true, created_at timestamptz default now()
    );
    create table repository_credentials (
      user_id text not null, provider varchar(16) not null, ciphertext text not null,
      updated_at timestamptz not null default now(), primary key(user_id,provider)
    );
    create table share_links (
      id uuid primary key default gen_random_uuid(), project_id uuid references projects(id), created_by text not null,
      share_token varchar(128) unique not null, access share_access_level default 'view', password varchar(255),
      expires_at timestamptz, is_active boolean default true, allowed_emails jsonb default '[]', click_count integer default 0,
      last_accessed_at timestamptz, created_at timestamptz default now(), updated_at timestamptz default now()
    );
    create table share_access (
      id uuid primary key default gen_random_uuid(), share_link_id uuid references share_links(id), email varchar(255),
      ip_address varchar(45), user_agent text, accessed_at timestamptz default now()
    );
  `);
  projectId = (await db.query<{ id: string }>("insert into projects(user_id,title,description) values ('owner','Synthetic Library','Private library fixture') returning id")).rows[0].id;
  // Sixteen current docs plus an inactive historical version which must never export.
  for (let i = 0; i < titles.length; i++) {
    await db.query("insert into documents(project_id,document_type,version,title,content,is_active,created_at) values($1,$2,$3,$4,$5,true,now()+$6::interval)",
      [projectId, types[i], i === 1 ? 2 : 1, titles[i], markers[i], `${i} seconds`]);
  }
  await db.query("insert into documents(project_id,document_type,version,title,content,is_active) values($1,'business_analysis',1,'Business Analysis','obsolete historical marker private',false)", [projectId]);
  linkIds = [];
  for (let i = 0; i < shareTokens.length; i++) {
    const row = await db.query<{ id: string }>("insert into share_links(project_id,created_by,share_token,password,expires_at,is_active,allowed_emails) values($1,'owner',$2,'synthetic-hash-never-exposed',$3,$4,'[\"private-fixture@example.invalid\"]') returning id",
      [projectId, shareTokens[i], new Date(Date.now() + (i === 1 ? -3600000 : 3600000)), i !== 2]);
    linkIds.push(row.rows[0].id);
  }
  registerTestJwt(app);
  await app.register(repositoryExportRoutes, { prefix: "/api/v1" });
  await app.register(shareRoutes, { prefix: "/api/v1" });
  owner = { authorization: `Bearer ${await signTestJwt("owner")}` };
  other = { authorization: `Bearer ${await signTestJwt("other")}` };
}, 20_000);
afterAll(async () => { await app.close(); await db.close(); });

beforeEach(async () => {
  requests = [];
  remoteFiles = new Map();
  failure = "none";
  await db.exec("delete from repository_credentials");
  vi.stubEnv("REPOSITORY_TOKEN_ENCRYPTION_KEY", secret);
  vi.stubGlobal("fetch", vi.fn((input: string, init?: RequestInit) => {
    const url = new URL(input);
    if (!["https://api.github.com", "https://gitlab.com"].includes(url.origin)) throw new Error("Unexpected external request in isolated stub");
    const method = init?.method ?? "GET";
    const body = JSON.parse(typeof init?.body === "string" ? init.body : "{}") as Record<string, unknown>;
    requests.push({ pathname: url.pathname, method, authorization: new Headers(init?.headers).get("authorization"), body, redirect: init?.redirect, hasDeadline: init?.signal instanceof AbortSignal });
    if (url.pathname === "/user/repos" && method === "POST") {
      if (failure === "create") return Promise.resolve(new Response(JSON.stringify({ message: `synthetic rejection may echo ${token}` }), { status: 422 }));
      if (failure === "network") throw new Error(`synthetic transport error ${token}`);
      if (failure === "malformed") return Promise.resolve(Response.json({ full_name: "fixture-owner/repo", html_url: `https://github.com/fixture-owner/repo?token=${token}` }, { status: 201 }));
      if (typeof body.name !== "string") throw new Error("Expected repository name");
      return Promise.resolve(Response.json({ full_name: `fixture-owner/${body.name}`, html_url: `https://github.com/fixture-owner/${body.name}`, private: failure === "public" ? false : body.private }, { status: 201 }));
    }
    if (method === "PUT" && /^\/repos\/fixture-owner\/[^/]+\/contents\//.test(url.pathname)) {
      if (failure === "upload" && remoteFiles.size === 1) return Promise.resolve(Response.json({ message: "synthetic upload rejected" }, { status: 403 }));
      if (typeof body.content !== "string") throw new Error("Expected base64 file content");
      remoteFiles.set(decodeURIComponent(url.pathname), Buffer.from(body.content, "base64").toString("utf8"));
      return Promise.resolve(Response.json({ content: { path: url.pathname } }, { status: 201 }));
    }
    if (url.origin === "https://gitlab.com" && url.pathname === "/api/v4/projects" && method === "POST") {
      if (typeof body.name !== "string") throw new Error("Expected GitLab repository name");
      return Promise.resolve(Response.json({ id: 123, path_with_namespace: `fixture-owner/${body.name}`, web_url: `https://gitlab.com/fixture-owner/${body.name}`, visibility: body.visibility, default_branch: "main" }, { status: 201 }));
    }
    if (url.origin === "https://gitlab.com" && url.pathname === "/api/v4/projects/123/repository/commits" && method === "POST") {
      if (!Array.isArray(body.actions)) throw new Error("Expected GitLab commit actions");
      for (const action of body.actions as Array<{ file_path: string; content: string }>) remoteFiles.set(action.file_path, action.content);
      return Promise.resolve(Response.json({ id: "synthetic-gitlab-commit" }, { status: 201 }));
    }
    throw new Error("Unexpected repository REST operation in isolated stub");
  }));
});
afterEach(() => { vi.unstubAllGlobals(); vi.unstubAllEnvs(); });

const repoPath = () => `/api/v1/projects/${projectId}/export/repository`;
const exportRequest = (name: string, rememberToken = true) => ({ provider: "github", accessToken: token, repositoryName: name, rememberToken });

describe("repository upload with real route, isolated database, and strict GitHub REST stub", () => {
  it("creates only a private synthetic repository and uploads all sixteen current documents, saves/reuses/forgets an account-bound token", async () => {
    expect((await app.inject({ method: "POST", url: repoPath(), payload: exportRequest("synthetic repo") })).statusCode).toBe(401);
    expect((await app.inject({ method: "POST", url: repoPath(), headers: other, payload: exportRequest("synthetic repo") })).statusCode).toBe(404);
    expect(requests).toHaveLength(0);
    const first = await app.inject({ method: "POST", url: repoPath(), headers: owner, payload: exportRequest("Synthetic private repo") });
    expect(first.statusCode).toBe(201);
    expect(first.headers["cache-control"]).toBe("private, no-store");
    expect(first.body).not.toContain(token);
    expect(first.json()).toMatchObject({ success: true, data: { repositoryName: "Synthetic-private-repo", filesCreated: 18, credentialSaved: true } });
    expect(requests[0].body).toMatchObject({ name: "Synthetic-private-repo", private: true });
    expect(requests).toHaveLength(19);
    expect(requests.every(r => r.authorization === `Bearer ${token}` && r.redirect === "error" && r.hasDeadline)).toBe(true);
    const contents = [...remoteFiles.values()].join("\n");
    expect(remoteFiles.size).toBe(18);
    expect(markers.every(marker => contents.includes(marker))).toBe(true);
    expect(contents).not.toContain("obsolete historical marker private");
    const meta = [...remoteFiles.entries()].find(([path]) => path.endsWith("/promptforge.json"))?.[1];
    const metadata = JSON.parse(meta ?? "{}") as { projectId?: string; documents?: Array<{ title: string; type: string; version: number }> };
    expect(metadata.projectId).toBe(projectId);
    expect(metadata.documents?.find(doc => doc.title === "Business Analysis")).toEqual({ title: "Business Analysis", type: "business_analysis", version: 2 });
    const credential = (await db.query<{ ciphertext: string }>("select ciphertext from repository_credentials where user_id='owner' and provider='github'")).rows[0].ciphertext;
    expect(credential).toMatch(/^v1\./);
    expect(credential).not.toContain(token);
    expect(openRepositoryCredential(Buffer.from(secret, "hex"), "owner", "github", credential)).toBe(token);
    expect(() => openRepositoryCredential(Buffer.from(secret, "hex"), "other", "github", credential)).toThrow();
    const second = await app.inject({ method: "POST", url: repoPath(), headers: owner, payload: { provider: "github", repositoryName: "synthetic-second" } });
    expect(second.statusCode).toBe(201);
    expect(requests[19].authorization).toBe(`Bearer ${token}`);
    const status = await app.inject({ url: "/api/v1/repository-credentials/github", headers: owner });
    expect(status.json()).toEqual({ success: true, data: { available: true, saved: true } });
    expect(status.body).not.toContain(credential);
    expect((await app.inject({ url: "/api/v1/repository-credentials/github", headers: other })).json()).toEqual({ success: true, data: { available: true, saved: false } });
    await app.inject({ method: "DELETE", url: "/api/v1/repository-credentials/github", headers: other });
    expect((await db.query("select * from repository_credentials")).rows).toHaveLength(1);
    await app.inject({ method: "DELETE", url: "/api/v1/repository-credentials/github", headers: owner });
    expect((await db.query("select * from repository_credentials")).rows).toHaveLength(0);
    const previousRequestCount = requests.length;
    expect((await app.inject({ method: "POST", url: repoPath(), headers: owner, payload: { provider: "github", repositoryName: "synthetic-forgotten" } })).statusCode).toBe(400);
    expect(requests).toHaveLength(previousRequestCount);
  });

  it("does not upload any project files when the provider fails to confirm private visibility", async () => {
    failure = "public";
    const response = await app.inject({ method: "POST", url: repoPath(), headers: owner, payload: exportRequest("synthetic-private-unconfirmed") });
    expect(response.statusCode).toBe(502);
    expect(response.body).toContain("No project files were uploaded");
    expect(requests).toHaveLength(1);
    expect(remoteFiles.size).toBe(0);
    expect((await db.query("select * from repository_credentials")).rows).toHaveLength(0);
  });

  it("preserves GitLab private export through its real REST implementation and one stub commit", async () => {
    const res = await app.inject({ method: "POST", url: repoPath(), headers: owner, payload: { provider: "gitlab", repositoryName: "synthetic-gitlab", accessToken: "glpat-synthetic-fixture-only", rememberToken: false } });
    expect(res.statusCode).toBe(201);
    expect(res.json()).toMatchObject({ success: true, data: { provider: "gitlab", filesCreated: 18 } });
    expect(requests).toHaveLength(2);
    expect(requests[0].body).toMatchObject({ visibility: "private", initialize_with_readme: true });
    expect(requests[1].body).toMatchObject({ branch: "main" });
    expect(remoteFiles.size).toBe(18);
    const text = [...remoteFiles.values()].join("\n");
    expect(markers.every(marker => text.includes(marker))).toBe(true);
    expect(text).not.toContain("obsolete historical marker private");
    expect((await db.query("select * from repository_credentials")).rows).toHaveLength(0);
  });

  it("returns a private stub repository URL on partial upload without pretending all files uploaded or saving the credential", async () => {
    failure = "upload";
    const res = await app.inject({ method: "POST", url: repoPath(), headers: owner, payload: exportRequest("synthetic-partial") });
    expect(res.statusCode).toBe(502);
    expect(res.json()).toMatchObject({ success: false, repositoryUrl: "https://github.com/fixture-owner/synthetic-partial" });
    expect(res.body).not.toContain(token);
    expect(remoteFiles.size).toBe(1);
    expect(requests).toHaveLength(3);
    expect((await db.query("select * from repository_credentials")).rows).toHaveLength(0);
  });

  it("never echoes a credential from a provider error response", async () => {
    failure = "create";
    const res = await app.inject({ method: "POST", url: repoPath(), headers: owner, payload: exportRequest("synthetic-rejected", false) });
    expect(res.statusCode).toBe(422);
    expect(res.body).not.toContain(token);
    expect(requests).toHaveLength(1);
    expect((await db.query("select * from repository_credentials")).rows).toHaveLength(0);
  });

  it.each(["malformed", "network"] as const)("does not expose provider credentials or malformed links when creation is %s", async (mode) => {
    failure = mode;
    const res = await app.inject({ method: "POST", url: repoPath(), headers: owner, payload: exportRequest("synthetic-unconfirmed", false) });
    expect(res.statusCode).toBe(502);
    expect(res.body).not.toContain(token);
    expect(res.body).not.toContain("repositoryUrl");
    expect(res.body).toContain("Check your provider account");
    expect(requests).toHaveLength(1);
    expect(remoteFiles.size).toBe(0);
    expect((await db.query("select * from repository_credentials")).rows).toHaveLength(0);
  });
});

describe("disabled public links protect even legacy synthetic records", () => {
  it("returns identical no-store 410 for active, expired, revoked and nonexistent tokens without mutating or recording access", async () => {
    for (const link of [...shareTokens, "synthetic-nonexistent-token"]) {
      for (const [method, suffix] of [["GET", "info"], ["POST", "access"], ["GET", "project"]] as const) {
        const res = await app.inject({ method, url: `/api/v1/public/share/${link}/${suffix}`, ...(method === "POST" ? { payload: { password: "synthetic attempt" } } : {}) });
        expect(res.statusCode).toBe(410);
        expect(res.headers["cache-control"]).toBe("no-store");
        expect(res.body).not.toContain(link);
        expect(res.body).not.toContain("Private library fixture");
        expect(res.body).not.toContain("synthetic-hash-never-exposed");
        expect(res.body).not.toContain("private-fixture@example.invalid");
      }
    }
    for (const headers of [owner, other]) {
      expect((await app.inject({ method: "GET", url: `/api/v1/projects/${projectId}/share`, headers })).statusCode).toBe(410);
      expect((await app.inject({ method: "POST", url: `/api/v1/projects/${projectId}/share`, headers, payload: { access: "view" } })).statusCode).toBe(410);
      for (const id of linkIds) {
        expect((await app.inject({ method: "PATCH", url: `/api/v1/share/${id}`, headers, payload: { isActive: false } })).statusCode).toBe(410);
        expect((await app.inject({ method: "DELETE", url: `/api/v1/share/${id}`, headers })).statusCode).toBe(410);
        expect((await app.inject({ method: "GET", url: `/api/v1/share/${id}/analytics`, headers })).statusCode).toBe(410);
      }
    }
    const links = await db.query<{ share_token: string; is_active: boolean; click_count: number; last_accessed_at: Date | null }>("select share_token,is_active,click_count,last_accessed_at from share_links order by share_token");
    expect(links.rows).toHaveLength(3);
    expect(links.rows.find(link => link.share_token === shareTokens[0])?.is_active).toBe(true);
    expect(links.rows.find(link => link.share_token === shareTokens[2])?.is_active).toBe(false);
    expect(links.rows.every(link => link.click_count === 0 && link.last_accessed_at === null)).toBe(true);
    expect((await db.query("select * from share_access")).rows).toHaveLength(0);
    expect(requests).toHaveLength(0);
  });
});
