import fs from "node:fs/promises";
import JSZip from "jszip";
import { PDFParse } from "pdf-parse";
import { PGlite } from "@electric-sql/pglite";
import { drizzle, type PgliteDatabase } from "drizzle-orm/pglite";
import { describe, expect, it, beforeAll, afterAll, vi } from "vitest";

const state = vi.hoisted(() => ({
  db: undefined as PgliteDatabase<typeof import("../../db/schema")> | undefined,
  generate: vi.fn(), usage: vi.fn(), limits: vi.fn(),
}));
vi.mock("../../db", () => ({ get db() { return state.db; } }));
vi.mock("../../services/notifications/inbox", () => ({ recordGenerationNotification: vi.fn() }));
vi.mock("../../services/ai/unified-catalog", () => ({ resolveModelSelection: (_userId: string, model?: string) => Promise.resolve({
  provider: "synthetic", model: model ?? "fixture-default", aiProvider: { name: "synthetic", generate: state.generate },
}) }));
vi.mock("../../services/ai/factory", () => ({ getAIProvider: () => { throw new Error("Unexpected real provider access in isolated QA"); } }));
vi.mock("../../services/billing", () => ({ billingService: { checkPlanLimits: state.limits, updateUsage: state.usage } }));
import * as schema from "../../db/schema";
import { ExportService, isLocalExportFile, removeLocalExportFile } from "../../services/export/export-service";
import { DocumentStore, documentStore } from "../../services/documents/document-store";
import { GenerationAlreadyRunningError, QueueManager } from "../../services/pipeline/queue-manager";
import { PipelineOrchestrator } from "../../services/pipeline/orchestrator";
import { DIRECT_DOCUMENT_SPECS } from "../../services/pipeline/direct-documents";
import * as agents from "../../services/agents";
import { REVIEW_DOCUMENT_SECTIONS, REVIEW_DOCUMENT_TITLES, requireDocumentRules } from "../../services/agents/document-rules";
import type { AIMessage } from "../../services/ai/types";
import { AGENT_EXECUTION_ORDER, type ProjectContext, type AgentType } from "../../services/pipeline/types";

const db = new PGlite();
const queue = new QueueManager();
const store = new DocumentStore();

beforeAll(async () => {
  await db.waitReady;
  state.db = drizzle(db, { schema });
  for (const item of [schema.projectStatusEnum, schema.jobStatusEnum, schema.agentTypeEnum, schema.agentStatusEnum, schema.documentTypeEnum, schema.exportFormatEnum, schema.exportStatusEnum]) {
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
    create table agent_executions (
      id uuid primary key default gen_random_uuid(), job_id uuid references generation_jobs(id) on delete cascade,
      agent_type agent_type not null, status agent_status not null default 'waiting', ai_provider varchar(64),
      ai_model varchar(128), tokens_used integer default 0, retry_count integer default 0, error_message text,
      validation_errors jsonb default '[]', output jsonb, started_at timestamptz, completed_at timestamptz,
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

  it("executes the real orchestrator through all sixteen agents and a scoped regeneration using synthetic outputs", async () => {
    const projectId = await createProject();
    const orchestrator = new PipelineOrchestrator();
    const calls: AgentType[] = [];
    let inFlight = 0;
    let peakInFlight = 0;
    const observed = new Set<string>();
    const mocks = {
      analyzer: agents.analyzerAgent, business_analysis: agents.businessAnalysisAgent, prd: agents.prdAgent,
      user_stories: agents.userStoriesAgent, architecture: agents.architectureAgent, database: agents.databaseAgent,
      backend: agents.backendAgent, frontend: agents.frontendAgent, api: agents.apiAgent,
      roadmap: agents.roadmapAgent, prompt_generator: agents.promptGeneratorAgent, validation: agents.validationAgent,
    };
    state.limits.mockResolvedValue({ allowed: true });
    state.usage.mockResolvedValue(undefined);
    state.generate.mockImplementation((messages: AIMessage[]) => {
      const reviewer = (["security", "scalability", "testing", "devops"] as const).find(agent => messages[0]?.content.startsWith(requireDocumentRules(agent) + "\n\nDOCUMENT OUTPUT BUDGET"));
      if (!reviewer) throw new Error("Unexpected synthetic provider request");
      calls.push(reviewer);
      const markdown = ["# " + REVIEW_DOCUMENT_TITLES[reviewer], ...REVIEW_DOCUMENT_SECTIONS[reviewer].map((heading, i) =>
        "## " + (i + 1) + ". " + heading + "\nSynthetic library workflow control and verification."),
        "## Key Inputs for Downstream Planning\n- Keep the scope boundary."].join("\n\n");
      return Promise.resolve({ content: markdown, usage: { promptTokens: 5, completionTokens: 7, totalTokens: 12 } });
    });
    for (const [agent, impl] of Object.entries(mocks)) {
      vi.spyOn(impl, "execute").mockImplementation(async () => {
        calls.push(agent as AgentType);
        peakInFlight = Math.max(peakInFlight, ++inFlight);
        await new Promise(resolve => setTimeout(resolve, agent === "user_stories" ? 180 : agent === "architecture" ? 80 : 25));
        inFlight--;
        return { rawMarkdown: `# Synthetic ${agent}\nLibrary checkout fixture`, description: "Synthetic concise summary" } as never;
      });
      vi.spyOn(impl, "getTokenEstimate").mockReturnValue({ input: 10, output: 20 });
    }
    const input = { projectId, userId: "synthetic-qa", projectName: "Library checkout QA", projectDescription: "An isolated synthetic library checkout plan", aiProvider: "synthetic", aiModel: "fixture-default", agentModels: { security: "fixture-review-model" }, generationOptions: { strategy: "specialist" }, backfillDescriptionOnAnalyzer: true };
    async function awaitTerminal(jobId: string) {
      for (let attempt = 0; attempt < 400; attempt++) {
        const progress = await orchestrator.getJobStatus(jobId);
        if (progress?.activeAgents?.length === 2) observed.add(progress.activeAgents.join(","));
        if (progress && ["completed", "failed", "cancelled"].includes(progress.status)) return progress;
        await new Promise(resolve => setTimeout(resolve, 20));
      }
      throw new Error("Synthetic orchestrator job did not reach a terminal state");
    }
    try {
      const jobId = await orchestrator.startGeneration({ ...input, enabledAgents: [...AGENT_EXECUTION_ORDER] });
      const first = await awaitTerminal(jobId);
      expect(first.status, first.error).toBe("completed");
      expect(first.progress).toBe(100);
      expect(first.failedAgents).toHaveLength(0);
      expect([...calls].sort()).toEqual([...AGENT_EXECUTION_ORDER].sort());
      expect(peakInFlight).toBe(2);
      expect(observed.has("user_stories,architecture")).toBe(true);
      expect(state.usage).toHaveBeenCalledTimes(16);
      expect(state.generate).toHaveBeenCalledTimes(4);
      const active = await store.getDocumentsForProject(projectId);
      expect(active).toHaveLength(16);
      expect(active.every(doc => doc.version === 1)).toBe(true);
      const executions = await db.query<{ agent_type: string; status: string; ai_model: string }>("select agent_type,status,ai_model from agent_executions where job_id=$1 order by created_at", [jobId]);
      expect(executions.rows).toHaveLength(16);
      expect(executions.rows.every(row => row.status === "completed")).toBe(true);
      expect(executions.rows.find(row => row.agent_type === "security")?.ai_model).toBe("fixture-review-model");
      expect((await db.query<{ description: string }>("select description from projects where id=$1", [projectId])).rows[0].description).toBe("Synthetic concise summary");
      const previous = active.find(doc => doc.title === "Business Analysis");
      calls.length = 0;
      const regeneration = await orchestrator.startGeneration({ ...input, enabledAgents: ["business_analysis"] });
      const second = await awaitTerminal(regeneration);
      expect(second.status, second.error).toBe("completed");
      expect(second.progress).toBe(100);
      expect(calls).toEqual(["business_analysis"]);
      const regenerated = await store.getDocumentsForProject(projectId);
      expect(regenerated).toHaveLength(16);
      expect(regenerated.find(doc => doc.title === "Business Analysis")?.version).toBe(2);
      expect(regenerated.filter(doc => doc.title !== "Business Analysis").map(doc => doc.id).sort()).toEqual(active.filter(doc => doc.title !== "Business Analysis").map(doc => doc.id).sort());
      expect((await store.getVersionHistory(projectId, "business_analysis", "Business Analysis")).map(doc => doc.id)).toContain(previous?.id);

      // The user-facing Quick plan must generate exactly these three documents.
      const quickId = await createProject();
      calls.length = 0;
      const quick = await orchestrator.startGeneration({ ...input, projectId: quickId, enabledAgents: ["analyzer", "business_analysis", "prd"] });
      const quickProgress = await awaitTerminal(quick);
      expect(quickProgress.status, quickProgress.error).toBe("completed");
      expect(quickProgress.progress).toBe(100);
      expect(calls).toEqual(["analyzer", "business_analysis", "prd"]);
      expect((await store.getDocumentsForProject(quickId)).map(doc => doc.title).sort()).toEqual([
        "Business Analysis", "Product Requirements Document", "Project Analysis",
      ]);
      expect(state.generate).toHaveBeenCalledTimes(4);
    } finally { vi.restoreAllMocks(); }
  }, 30_000);

  it("defaults to direct Markdown, fills four draft slots, saves all sixteen, and regenerates only the selected document", async () => {
    const projectId = await createProject();
    const orchestrator = new PipelineOrchestrator();
    state.limits.mockResolvedValue({ allowed: true });
    state.usage.mockResolvedValue(undefined);
    state.generate.mockClear();
    let inFlight = 0;
    let peak = 0;
    const started: AgentType[] = [];
    const finished: AgentType[] = [];
    const produced = new Map<AgentType, string>();
    let refilledDuringSlowDraft = false;
    state.generate.mockImplementation(async (messages: AIMessage[]) => {
      const agent = AGENT_EXECUTION_ORDER.find(type => messages[0].content.includes(`self-contained ${DIRECT_DOCUMENT_SPECS[type].title} document`));
      if (!agent) throw new Error("Expected direct document request");
      if (agent !== "analyzer") expect(messages[1].content).toContain("Shared Project Analysis");
      if (agent === "validation") {
        expect(finished).toHaveLength(15);
        for (const [type, content] of produced) if (type !== "validation") expect(messages[1].content).toContain(content);
      }
      if (agent === "database" && !finished.includes("business_analysis")) refilledDuringSlowDraft = true;
      started.push(agent); peak = Math.max(peak, ++inFlight);
      await new Promise(resolve => setTimeout(resolve, agent === "business_analysis" ? 400 : agent === "analyzer" ? 15 : 25));
      inFlight--; finished.push(agent);
      const spec = DIRECT_DOCUMENT_SPECS[agent];
      const markdown = [`# ${spec.title}`, ...spec.sections.map(section => `## ${section}\nSpecific library reservation and checkout requirements.`)].join("\n\n");
      produced.set(agent, markdown);
      return { content: markdown, usage: { promptTokens: 5, completionTokens: 12, totalTokens: 17 } };
    });
    const input = { projectId, userId: "synthetic-qa", projectName: "Direct document test", projectDescription: "An isolated library checkout project", aiProvider: "synthetic", aiModel: "fixture-default", agentModels: { api: "fixture-api-model" }, scaleTarget: "small" };
    async function terminal(jobId: string) {
      for (let i = 0; i < 400; i++) {
        const state = await orchestrator.getJobStatus(jobId);
        if (state && ["completed", "failed", "cancelled"].includes(state.status)) return state;
        await new Promise(resolve => setTimeout(resolve, 20));
      }
      throw new Error("Direct job failed to reach terminal state");
    }
    const jobId = await orchestrator.startGeneration(input);
    const progress = await terminal(jobId);
    expect(progress.status, progress.error).toBe("completed");
    expect(progress.progress).toBe(100);
    expect(started[0]).toBe("analyzer");
    expect(started.at(-1)).toBe("validation");
    expect(started).toHaveLength(16);
    expect(new Set(started).size).toBe(16);
    expect(peak).toBe(4);
    expect(refilledDuringSlowDraft).toBe(true);
    const docs = await store.getDocumentsForProject(projectId);
    expect(docs).toHaveLength(16);
    for (const [type, markdown] of produced) expect(docs.find(doc => doc.title === DIRECT_DOCUMENT_SPECS[type].title)?.content).toBe(markdown);
    const rows = (await db.query<{agent_type: string; ai_model: string}>("select agent_type,ai_model from agent_executions where job_id=$1", [jobId])).rows;
    expect(rows.find(row => row.agent_type === "api")?.ai_model).toBe("fixture-api-model");
    started.length = 0; finished.length = 0;
    const regen = await terminal(await orchestrator.startGeneration({ ...input, enabledAgents: ["api"] }));
    expect(regen.status, regen.error).toBe("completed");
    expect(started).toEqual(["api"]);
    const after = await store.getDocumentsForProject(projectId);
    expect(after).toHaveLength(16);
    expect(after.find(doc => doc.title === "API Specification")?.version).toBe(2);
    expect(after.filter(doc => doc.title !== "API Specification").map(doc => doc.id).sort()).toEqual(docs.filter(doc => doc.title !== "API Specification").map(doc => doc.id).sort());
  }, 30_000);

  it("continues independent direct documents after a provider failure and sends real gaps to validation", async () => {
    const projectId = await createProject();
    const orchestrator = new PipelineOrchestrator();
    state.limits.mockResolvedValue({ allowed: true });
    state.generate.mockImplementation((messages: AIMessage[]) => {
      const agent = AGENT_EXECUTION_ORDER.find(type => messages[0].content.includes(`self-contained ${DIRECT_DOCUMENT_SPECS[type].title} document`));
      if (!agent) throw new Error("Unexpected agent");
      if (agent === "prd") return Promise.reject(new Error("API error (HTTP 403): model denied"));
      if (agent === "validation") {
        expect(messages[1].content).toContain("--- Product Requirements Document ---\n[Not available / not generated]");
        expect(messages[1].content).toContain("Specific tool reservation requirements.");
      }
      const spec = DIRECT_DOCUMENT_SPECS[agent];
      return Promise.resolve({ content: [`# ${spec.title}`, ...spec.sections.map(section => `## ${section}\nSpecific tool reservation requirements.`)].join("\n\n"), usage: { promptTokens: 5, completionTokens: 12, totalTokens: 17 } });
    });
    const jobId = await orchestrator.startGeneration({ projectId, userId: "synthetic-qa", projectName: "Partial direct fixture", projectDescription: "Tool reservation project", aiProvider: "synthetic", aiModel: "fixture-default", enabledAgents: ["analyzer", "prd", "api", "validation"] });
    let progress = await orchestrator.getJobStatus(jobId);
    for (let i = 0; i < 300 && progress?.status !== "failed"; i++) { await new Promise(resolve => setTimeout(resolve, 20)); progress = await orchestrator.getJobStatus(jobId); }
    expect(progress?.status).toBe("failed");
    expect(progress?.failedAgents).toEqual(["prd"]);
    expect((await store.getDocumentsForProject(projectId)).map(doc => doc.title).sort()).toEqual(["API Specification", "Project Analysis", "Validation Report"]);
  }, 15_000);

  it("does not persist a provider response received after an in-flight generation is cancelled", async () => {
    const projectId = await createProject();
    const orchestrator = new PipelineOrchestrator();
    state.limits.mockResolvedValue({ allowed: true });
    let start!: () => void;
    let release!: () => void;
    const started = new Promise<void>(resolve => { start = resolve; });
    const gate = new Promise<void>(resolve => { release = resolve; });
    const analyzer = vi.spyOn(agents.analyzerAgent, "execute").mockImplementation(async () => {
      start();
      await gate;
      return { rawMarkdown: "# Synthetic late response" } as never;
    });
    vi.spyOn(agents.analyzerAgent, "getTokenEstimate").mockReturnValue({ input: 10, output: 20 });
    try {
      const jobId = await orchestrator.startGeneration({ projectId, userId: "synthetic-qa", projectName: "Cancelled fixture", projectDescription: "Cancel while mock response is withheld", aiProvider: "synthetic", aiModel: "fixture-default", generationOptions: { strategy: "specialist" } });
      await started;
      await orchestrator.cancelJob(jobId);
      release();
      for (let i = 0; i < 100; i++) {
        const row = (await db.query<{ status: string; output: unknown }>("select status,output from agent_executions where job_id=$1", [jobId])).rows[0];
        if (row && ["completed", "failed"].includes(row.status)) break;
        await new Promise(resolve => setTimeout(resolve, 20));
      }
      expect(analyzer).toHaveBeenCalledTimes(1);
      expect((await orchestrator.getJobStatus(jobId))?.status).toBe("cancelled");
      expect(await store.getDocumentsForProject(projectId)).toHaveLength(0);
      const job = await queue.getJob(jobId);
      expect((job.context as ProjectContext).documents).toEqual({});
      const row = (await db.query<{ status: string; output: unknown }>("select status,output from agent_executions where job_id=$1", [jobId])).rows[0];
      expect(row.output).toBeNull();
      expect(row.status).not.toBe("completed");
    } finally { release(); vi.restoreAllMocks(); }
  }, 15_000);

  it("rolls back document, context and execution together when persistence fails", async () => {
    const projectId = await createProject();
    const orchestrator = new PipelineOrchestrator();
    state.limits.mockResolvedValue({ allowed: true });
    vi.spyOn(agents.analyzerAgent, "execute").mockResolvedValue({ rawMarkdown: "# Synthetic rollback fixture" } as never);
    vi.spyOn(agents.analyzerAgent, "getTokenEstimate").mockReturnValue({ input: 10, output: 20 });
    const rollbackStore = new DocumentStore();
    const write = vi.spyOn(documentStore, "storeAgentOutput").mockImplementation(async (...args) => {
      await rollbackStore.storeAgentOutput(...args);
      // Inject failure after a real document insert, before context/execution commit.
      throw new Error("Synthetic storage transaction failure");
    });
    try {
      const jobId = await orchestrator.startGeneration({ projectId, userId: "synthetic-qa", projectName: "Rollback fixture", projectDescription: "Synthetic write failure after the document inserts", aiProvider: "synthetic", aiModel: "fixture-default", generationOptions: { strategy: "specialist" } });
      let progress = await orchestrator.getJobStatus(jobId);
      for (let i = 0; i < 300 && progress?.status !== "failed"; i++) {
        await new Promise(resolve => setTimeout(resolve, 20));
        progress = await orchestrator.getJobStatus(jobId);
      }
      expect(write).toHaveBeenCalledTimes(1);
      expect(progress?.status).toBe("failed");
      expect(progress?.error).toContain("internal processing error");
      expect(progress?.error).not.toContain("Synthetic storage transaction failure");
      expect(await store.getDocumentsForProject(projectId)).toHaveLength(0);
      const job = await queue.getJob(jobId);
      expect((job.context as ProjectContext).documents).toEqual({});
      const row = (await db.query<{ status: string; output: unknown }>("select status,output from agent_executions where job_id=$1", [jobId])).rows[0];
      expect(row.output).toBeNull();
      expect(row.status).not.toBe("completed");
    } finally { vi.restoreAllMocks(); }
  }, 15_000);

  it.each(["cancel", "delete"] as const)("does not start a provider request after %s during preparation", async (action) => {
    const projectId = await createProject();
    const orchestrator = new PipelineOrchestrator();
    state.limits.mockResolvedValue({ allowed: true });
    state.generate.mockClear();
    let start!: () => void;
    let release!: () => void;
    let finish!: () => void;
    const started = new Promise<void>(resolve => { start = resolve; });
    const gate = new Promise<void>(resolve => { release = resolve; });
    const finished = new Promise<void>(resolve => { finish = resolve; });
    vi.spyOn(agents.analyzerAgent, "execute").mockImplementation(async (provider) => {
      start();
      await gate;
      try {
        await provider.generate([{ role: "user", content: "Synthetic never-sent request" }]);
        return { rawMarkdown: "Unexpected provider output" } as never;
      } finally { finish(); }
    });
    try {
      const jobId = await orchestrator.startGeneration({ projectId, userId: "synthetic-qa", projectName: "Preparation cancel fixture", projectDescription: "Cancel before mock provider is invoked", aiProvider: "synthetic", aiModel: "fixture-default", generationOptions: { strategy: "specialist" } });
      await started;
      if (action === "cancel") await orchestrator.cancelJob(jobId);
      else await db.query("delete from projects where id=$1", [projectId]);
      release();
      await finished;
      expect(state.generate).not.toHaveBeenCalled();
      const status = await orchestrator.getJobStatus(jobId);
      if (action === "cancel") expect(status?.status).toBe("cancelled");
      else expect(status).toBeNull();
      expect(await store.getDocumentsForProject(projectId)).toHaveLength(0);
    } finally { release(); vi.restoreAllMocks(); }
  }, 15_000);

  it("rejects an invalid or empty scoped generation before billing or any job creation", async () => {
    const projectId = await createProject();
    const orchestrator = new PipelineOrchestrator();
    state.limits.mockClear();
    state.generate.mockClear();
    const input = { projectId, userId: "synthetic-qa", projectName: "Invalid selection fixture", projectDescription: "This invalid selection must not infer", aiProvider: "synthetic" };
    await expect(orchestrator.startGeneration({ ...input, enabledAgents: ["not-an-agent" as AgentType] })).rejects.toThrow("valid agents");
    await expect(orchestrator.startGeneration({ ...input, enabledAgents: [] })).rejects.toThrow("valid agents");
    await expect(orchestrator.startGeneration({ ...input, aiModel: " " })).rejects.toThrow("valid agents");
    expect(state.limits).not.toHaveBeenCalled();
    expect(state.generate).not.toHaveBeenCalled();
    expect(await queue.getLatestJobForProject(projectId)).toBeUndefined();
  });

});
