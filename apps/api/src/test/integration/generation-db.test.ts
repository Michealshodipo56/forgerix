import fs from "node:fs/promises";
import JSZip from "jszip";
import { PDFParse } from "pdf-parse";
import { PGlite } from "@electric-sql/pglite";
import { drizzle, type PgliteDatabase } from "drizzle-orm/pglite";
import { describe, expect, it, beforeAll, afterAll, vi } from "vitest";

const state = vi.hoisted(() => ({ db: undefined as PgliteDatabase<typeof import("../../db/schema")> | undefined }));
vi.mock("../../db", () => ({ get db() { return state.db; } }));
vi.mock("../../services/notifications/inbox", () => ({ recordGenerationNotification: vi.fn() }));
import * as schema from "../../db/schema";
import { ExportService, isLocalExportFile, removeLocalExportFile } from "../../services/export/export-service";
import { DocumentStore } from "../../services/documents/document-store";
import { GenerationAlreadyRunningError, QueueManager } from "../../services/pipeline/queue-manager";
import { AGENT_EXECUTION_ORDER, type ProjectContext } from "../../services/pipeline/types";

const db = new PGlite();
const queue = new QueueManager();
const store = new DocumentStore();

beforeAll(async () => {
  await db.waitReady;
  state.db = drizzle(db, { schema });
  for (const item of [schema.projectStatusEnum, schema.jobStatusEnum, schema.agentTypeEnum, schema.documentTypeEnum, schema.exportFormatEnum, schema.exportStatusEnum]) {
    await db.exec(`create type ${item.enumName} as enum (${item.enumValues.map(x => "'" + x + "'").join(",")})`);
  }
  await db.exec(`
    create table projects (
      id uuid primary key default gen_random_uuid(), user_id text not null default 'synthetic-qa',
      team_id uuid, title varchar(256) not null default 'Test project', description text not null default 'Synthetic library tool',
      prompt text, tech_preferences jsonb default '{}', memory jsonb default '{}', scale_target text default 'small',
      status project_status default 'draft', generation_count integer default 0, is_public boolean default false,
      created_from_template_id uuid, created_at timestamptz default now(), updated_at timestamptz default now()
    );
    create table generation_jobs (
      id uuid primary key default gen_random_uuid(), project_id uuid references projects(id) on delete cascade,
      status job_status not null default 'queued', current_agent agent_type,
      completed_agents jsonb default '[]', failed_agents jsonb default '[]', context jsonb default '{}',
      ai_provider varchar(64), ai_model varchar(128), total_tokens integer default 0,
      retry_count integer default 0, error_message text, started_at timestamptz, completed_at timestamptz,
      created_at timestamptz default now(), updated_at timestamptz default now()
    );
    create table documents (
      id uuid primary key default gen_random_uuid(), project_id uuid references projects(id) on delete cascade,
      job_id uuid references generation_jobs(id), agent_execution_id uuid, document_type document_type not null,
      version integer not null default 1, title varchar(256) not null, content text not null, metadata jsonb default '{}',
      is_active boolean default true, created_at timestamptz default now(), updated_at timestamptz default now()
    );
    create table export_jobs (
      id uuid primary key default gen_random_uuid(), project_id uuid references projects(id), user_id text not null,
      format export_format not null, status export_status not null default 'pending', file_path text, download_url text,
      options jsonb default '{}', error_message text, started_at timestamptz, completed_at timestamptz,
      expires_at timestamptz, created_at timestamptz default now(), updated_at timestamptz default now()
    );
  `);
}, 20_000);

afterAll(async () => { await db.close(); });

async function createProject() {
  const result = await db.query<{ id: string }>("insert into projects default values returning id");
  return result.rows[0].id;
}

function context(projectId: string): ProjectContext {
  return { projectId, userId: "synthetic-qa", projectName: "Test planning app", projectDescription: "A small library tool",
    techPreferences: {}, scaleTarget: "small", aiProvider: "mock", aiModel: "mock-model", documents: {}, metadata: {} } as ProjectContext;
}

describe("isolated PostgreSQL generation and document persistence (synthetic provider outputs)", () => {
  it("stores all sixteen documents, regenerates one, preserves history and restores only that document", async () => {
    const projectId = await createProject();
    const first = await queue.createJob({ projectId, context: context(projectId), aiProvider: "mock" });
    await queue.startJob(first.id);
    for (const agent of AGENT_EXECUTION_ORDER) {
      await store.storeAgentOutput(projectId, agent, { rawMarkdown: "# " + agent + "\nSynthetic document version 1." }, first.id);
    }
    await queue.completeJob(first.id, projectId);
    const documents = await store.getDocumentsForProject(projectId);
    expect(documents).toHaveLength(16);
    expect(documents.every(doc => doc.version === 1)).toBe(true);
    const business = documents.find(doc => doc.title === "Business Analysis");
    if (!business) throw new Error("Expected initial business analysis");
    const second = await queue.createJob({ projectId, context: context(projectId), aiProvider: "mock" });
    await queue.startJob(second.id);
    const regenerated = await store.storeAgentOutput(projectId, "business_analysis", { rawMarkdown: "# Business Analysis\nSynthetic new version." }, second.id);
    await queue.completeJob(second.id, projectId);
    expect(regenerated.version).toBe(2);
    const active = await store.getDocumentsForProject(projectId);
    expect(active).toHaveLength(16);
    expect(active.find(doc => doc.title === "Business Analysis")?.id).toBe(regenerated.id);
    expect(active.find(doc => doc.title === "Project Analysis")).toBeDefined();
    expect(active.find(doc => doc.title === "Validation Report")).toBeDefined();
    const history = await store.getVersionHistory(projectId, "business_analysis", "Business Analysis");
    expect(history.map(doc => doc.id)).toEqual([business.id]);
    const restored = await store.restoreVersion(business.id, projectId, business.documentType, business.title);
    expect(restored.isActive).toBe(true);
    const after = await store.getDocumentsForProject(projectId);
    expect(after).toHaveLength(16);
    expect(after.find(doc => doc.title === "Business Analysis")?.id).toBe(business.id);
    const info = await db.query<{ generation_count: number; status: string }>("select generation_count,status from projects where id=$1", [projectId]);
    expect(info.rows[0]).toEqual({ generation_count: 2, status: "completed" });
  }, 15_000);

  it("rejects a duplicate queued/running job and cancellation cannot be overwritten", async () => {
    const projectId = await createProject();
    const job = await queue.createJob({ projectId, context: context(projectId), aiProvider: "mock" });
    await expect(queue.createJob({ projectId, context: context(projectId), aiProvider: "mock" })).rejects.toBeInstanceOf(GenerationAlreadyRunningError);
    await queue.startJob(job.id);
    await queue.cancelJob(job.id, projectId);
    expect(await queue.completeJob(job.id, projectId)).toBeUndefined();
    expect((await queue.getJob(job.id)).status).toBe("cancelled");
    await expect(store.storeAgentOutput(projectId, "prd", { rawMarkdown: "# Late response" }, job.id)).rejects.toThrow("no longer running");
    expect(await store.getDocumentsForProject(projectId)).toEqual([]);
    const next = await queue.createJob({ projectId, context: context(projectId), aiProvider: "mock" });
    expect(next.status).toBe("queued");
  });
  it("exports real markdown, JSON, ZIP, and PDF files with all content; denies cross-account export", async () => {
    const projectId = await createProject();
    const job = await queue.createJob({ projectId, context: context(projectId), aiProvider: "mock" });
    await queue.startJob(job.id);
    await store.storeAgentOutput(projectId, "prd", { rawMarkdown: "# Synthetic PRD" }, job.id);
    await store.storeAgentOutput(projectId, "architecture", { rawMarkdown: "# Synthetic Architecture" }, job.id);
    await store.storeDocument({ projectId, jobId: job.id, documentType: "prd", title: "Feature: A", content: "First collision marker" });
    await store.storeDocument({ projectId, jobId: job.id, documentType: "prd", title: "Feature? A", content: "Second collision marker" });
    await queue.completeJob(job.id, projectId);
    await db.query("update projects set title=$1 where id=$2", ["long-title-" + "x".repeat(220), projectId]);
    const exports = new ExportService();
    const unauthorized = await exports.exportProject(projectId, "other-test-user", { format: "zip" });
    expect(unauthorized.success).toBe(false);
    expect(unauthorized.jobId).toBe("");
    for (const format of ["markdown", "json", "zip", "pdf"] as const) {
      const result = await exports.exportProject(projectId, "synthetic-qa", { format, includeMeta: true });
      expect(result.success).toBe(true);
      let status = await exports.getExportStatus(result.jobId, "synthetic-qa");
      for (let i=0; i<100 && status.status !== "completed" && status.status !== "failed"; i++) {
        await new Promise(resolve => setTimeout(resolve, 20));
        status = await exports.getExportStatus(result.jobId, "synthetic-qa");
      }
      expect(status.status).toBe("completed");
      await expect(exports.downloadExport(result.jobId, "other-test-user")).rejects.toThrow("Unauthorized");
      const file = await exports.downloadExport(result.jobId, "synthetic-qa");
      expect(isLocalExportFile(file.filePath)).toBe(true);
      expect(Buffer.byteLength(file.filename)).toBeLessThan(200);
      try {
        const buffer = await fs.readFile(file.filePath);
        if (format === "zip") {
          const zip = await JSZip.loadAsync(buffer);
          expect(Object.keys(zip.files).some(name => name.includes("prd"))).toBe(true);
          expect(Object.keys(zip.files).some(name => name.includes("architecture"))).toBe(true);
          const entries = Object.values(zip.files).filter(entry => !entry.dir && entry.name.startsWith("documents/"));
          expect(entries).toHaveLength(4);
          const content = (await Promise.all(entries.map(entry => entry.async("string")))).join("\n");
          expect(content).toContain("First collision marker");
          expect(content).toContain("Second collision marker");
        } else if (format === "json") {
          const payload = JSON.parse(buffer.toString()) as { documents: unknown[] };
          expect(payload.documents).toHaveLength(4);
        } else if (format === "pdf") {
          const parser = new PDFParse({ data: Uint8Array.from(buffer) });
          try {
            const result = await parser.getText();
            expect(result.text).toContain("Synthetic PRD");
            expect(result.text).toContain("Synthetic Architecture");
            expect(result.text).toContain("First collision marker");
            expect(result.text).toContain("Second collision marker");
          } finally { await parser.destroy(); }
        } else {
          expect(buffer.toString()).toContain("Synthetic PRD");
          expect(buffer.toString()).toContain("Synthetic Architecture");
        }
      } finally { expect(await removeLocalExportFile(file.filePath)).toBe(true); }
      expect((await exports.getExportStatus(result.jobId, "synthetic-qa")).status).toBe("failed");
    }
    expect(await removeLocalExportFile("/tmp/unrelated-private.json")).toBe(false);
  }, 30_000);

});
