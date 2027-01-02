import { eq, desc, inArray, or } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { z } from "zod";

import { db } from "../db";
import { removeLocalExportFile } from "../services/export/export-service";
import {
  agentExecutions,
  documents,
  exportJobs,
  generationJobs,
  projects,
  shareAccess,
  shareLinks,
} from "../db/schema";
import {
  createFactId,
  emptyProjectMemory,
  normalizeProjectMemory,
  type MemoryFact,
  type ProjectMemory,
} from "../services/memory/project-memory";
import { InvalidGenerationSelectionError } from "../services/pipeline/agent-plan";
import { generateSchema } from "../services/pipeline/generation-request";
import { summarizeJobProgress } from "../services/pipeline/job-progress";
import { orchestrator } from "../services/pipeline/orchestrator";
import type { AgentType, ProjectContext } from "../services/pipeline/types";
import { GenerationAlreadyRunningError, queueManager } from "../services/pipeline/queue-manager";

const memorySchema = z
  .object({
    schema: z.literal(1).optional(),
    facts: z
      .array(
        z.object({
          id: z.string().optional(),
          content: z.string().min(1),
          tags: z.array(z.string()).optional().default([]),
          createdAt: z.number().optional(),
        }),
      )
      .optional()
      .default([]),
    constraints: z.array(z.string()).optional().default([]),
    stack: z.array(z.string()).optional().default([]),
    preferences: z.record(z.string(), z.string()).optional().default({}),
  })
  .optional();

const createProjectSchema = z.object({
  title: z.string().min(1).max(256),
  description: z.string().trim().min(1).max(12000),
  /** Full original idea/brief. Defaults to `description` when omitted. */
  prompt: z.string().trim().min(1).max(12000).optional(),
  techPreferences: z.record(z.string(), z.any()).optional().default({}),
  memory: memorySchema,
  scaleTarget: z
    .enum(["small", "medium", "large", "enterprise"])
    .optional()
    .default("medium"),
  isPublic: z.boolean().optional().default(false),
});

// Zod 4 applies defaults beneath optional fields. PATCH must not inherit
// POST defaults, because an omitted field is not a requested update.
const updateProjectSchema = z.object({
  title: createProjectSchema.shape.title.optional(),
  description: createProjectSchema.shape.description.optional(),
  prompt: createProjectSchema.shape.prompt,
  techPreferences: z.record(z.string(), z.any()).optional(),
  memory: memorySchema,
  scaleTarget: z.enum(["small", "medium", "large", "enterprise"]).optional(),
  isPublic: z.boolean().optional(),
});

const addFactSchema = z.object({
  content: z.string().min(1).max(2000),
  tags: z.array(z.string()).optional().default([]),
});


async function getOwnedProject(id: string, userId: string) {
  const [project] = await db
    .select()
    .from(projects)
    .where(eq(projects.id, id))
    .limit(1);

  if (!project) return { ok: false as const, error: "not_found" as const };
  if (project.userId !== userId) {
    return { ok: false as const, error: "forbidden" as const };
  }
  return { ok: true as const, project };
}

export default async function projectRoutes(server: FastifyInstance) {
  server.addHook("preValidation", async (request, reply) => {
    void reply.header("Cache-Control", "private, no-store");
    try {
      await request.jwtVerify();
    } catch (err) {
      const reason = err instanceof Error ? err.message : String(err);
      server.log.warn({ reason }, "JWT verification failed on project route");
      return reply.status(401).send({ error: "Unauthorized", reason });
    }
  });

  await server.get("/projects", async (request, reply) => {
    try {
      const user = request.user as { sub: string };

      const userProjects = await db
        .select()
        .from(projects)
        .where(eq(projects.userId, user.sub))
        .orderBy(desc(projects.createdAt));

      // A fresh login cannot depend on in-memory/SSE progress saved by the old tab.
      const generatingIds = userProjects.filter((project) => project.status === "generating").map((project) => project.id);
      if (!generatingIds.length) return reply.send({ projects: userProjects });

      const jobs = await db.selectDistinctOn([generationJobs.projectId], {
        projectId: generationJobs.projectId,
        status: generationJobs.status,
        completedAgents: generationJobs.completedAgents,
        context: generationJobs.context,
      }).from(generationJobs)
        .where(inArray(generationJobs.projectId, generatingIds))
        .orderBy(generationJobs.projectId, desc(generationJobs.createdAt), desc(generationJobs.id));
      const jobsByProject = new Map(jobs.map((job) => [job.projectId, job]));

      return reply.send({
        projects: userProjects.map((project) => {
          const job = jobsByProject.get(project.id);
          if (!job) return project;
          const enabled = (job.context as ProjectContext | null)?.enabledAgents;
          const { progress } = summarizeJobProgress((job.completedAgents as AgentType[]) || [], enabled);
          const status = job.status === "completed" ? "completed"
            : job.status === "failed" ? "failed"
            : job.status === "cancelled" ? "draft"
            : project.status;
          return { ...project, status, progress };
        }),
      });
    } catch (error) {
      server.log.error(error);
      return reply.status(500).send({ error: "Internal server error" });
    }
  });

  await server.post("/projects", async (request, reply) => {
    try {
      const user = request.user as { sub?: string } | null;
      if (!user?.sub) {
        return reply.status(401).send({ error: "Unauthorized" });
      }

      // Accept either `title` or legacy `name` from clients
      const rawBody =
        request.body && typeof request.body === "object"
          ? (request.body as Record<string, unknown>)
          : {};
      const normalizedBody = {
        ...rawBody,
        title:
          (typeof rawBody.title === "string" && rawBody.title) ||
          (typeof rawBody.name === "string" && rawBody.name) ||
          undefined,
      };

      const parsed = createProjectSchema.safeParse(normalizedBody);
      if (!parsed.success) {
        return reply.status(400).send({
          error: "Invalid project data",
          details: parsed.error.issues.map((i) => ({
            path: i.path.join("."),
            message: i.message,
          })),
        });
      }

      const data = parsed.data;
      const memory = normalizeProjectMemory(data.memory ?? emptyProjectMemory());
      const title = data.title.trim().slice(0, 256);

      const [newProject] = await db
        .insert(projects)
        .values({
          userId: user.sub,
          title,
          description: data.description.trim(),
          prompt: (data.prompt ?? data.description).trim(),
          techPreferences: data.techPreferences ?? {},
          memory,
          scaleTarget: data.scaleTarget ?? "medium",
          isPublic: data.isPublic ?? false,
        })
        .returning();

      if (!newProject) {
        return reply.status(500).send({ error: "Failed to create project" });
      }

      return reply.status(201).send({ project: newProject });
    } catch (error) {
      server.log.error(error);
      const message =
        error instanceof Error ? error.message : "Invalid project data";
      return reply.status(400).send({
        error: "Invalid project data",
        details: message,
      });
    }
  });

  await server.get("/projects/:id", async (request, reply) => {
    try {
      const user = request.user as { sub: string };
      const { id } = request.params as { id: string };
      const result = await getOwnedProject(id, user.sub);

      if (!result.ok) {
        if (result.error === "not_found") {
          return reply.status(404).send({ error: "Project not found" });
        }
        return reply.status(403).send({ error: "Forbidden" });
      }

      return reply.send({ project: result.project });
    } catch (error) {
      server.log.error(error);
      return reply.status(500).send({ error: "Internal server error" });
    }
  });

  /**
   * Latest generation job for a project — used to resume the live progress
   * UI after the user navigates away and comes back.
   * GET /projects/:id/generation
   */
  await server.get("/projects/:id/generation", async (request, reply) => {
    try {
      const user = request.user as { sub: string };
      const { id } = request.params as { id: string };
      const result = await getOwnedProject(id, user.sub);

      if (!result.ok) {
        if (result.error === "not_found") {
          return reply.status(404).send({ error: "Project not found" });
        }
        return reply.status(403).send({ error: "Forbidden" });
      }

      const latest = await queueManager.getLatestJobForProject(id);
      if (!latest) {
        return reply.send({ job: null });
      }

      const status = await orchestrator.getJobStatus(latest.id);
      return reply.send({ job: status });
    } catch (error) {
      server.log.error(error);
      return reply.status(500).send({ error: "Internal server error" });
    }
  });

  await server.patch("/projects/:id", async (request, reply) => {
    try {
      const user = request.user as { sub: string };
      const { id } = request.params as { id: string };

      // Accept either `title` or legacy `name` from clients (mirrors POST /projects)
      const rawBody =
        request.body && typeof request.body === "object"
          ? (request.body as Record<string, unknown>)
          : {};
      const normalizedBody =
        typeof rawBody.title !== "string" && typeof rawBody.name === "string"
          ? { ...rawBody, title: rawBody.name }
          : rawBody;

      const data = updateProjectSchema.parse(normalizedBody);

      const [project] = await db
        .select({ userId: projects.userId })
        .from(projects)
        .where(eq(projects.id, id))
        .limit(1);

      if (!project) {
        return reply.status(404).send({ error: "Project not found" });
      }

      if (project.userId !== user.sub) {
        return reply.status(403).send({ error: "Forbidden" });
      }

      const patch: Record<string, unknown> = {
        ...data,
        updatedAt: new Date(),
      };
      if (data.memory) {
        patch.memory = normalizeProjectMemory(data.memory);
      }

      const [updatedProject] = await db
        .update(projects)
        .set(patch)
        .where(eq(projects.id, id))
        .returning();

      return reply.send({ project: updatedProject });
    } catch (error) {
      server.log.error(error);
      return reply.status(400).send({ error: "Invalid project data" });
    }
  });

  /**
   * Add a memory fact (Ted-style "remember that…")
   * POST /projects/:id/memory/facts
   */
  await server.post("/projects/:id/memory/facts", async (request, reply) => {
    try {
      const user = request.user as { sub: string };
      const { id } = request.params as { id: string };
      const body = addFactSchema.parse(request.body);

      const [project] = await db
        .select()
        .from(projects)
        .where(eq(projects.id, id))
        .limit(1);

      if (!project) {
        return reply.status(404).send({ error: "Project not found" });
      }
      if (project.userId !== user.sub) {
        return reply.status(403).send({ error: "Forbidden" });
      }

      const memory = normalizeProjectMemory(project.memory);
      const fact: MemoryFact = {
        id: createFactId(),
        content: body.content.trim(),
        tags: body.tags.map((t) => t.toLowerCase()),
        createdAt: Date.now(),
      };
      memory.facts.unshift(fact);

      const [updated] = await db
        .update(projects)
        .set({ memory, updatedAt: new Date() })
        .where(eq(projects.id, id))
        .returning();

      return reply.status(201).send({ fact, memory: updated.memory });
    } catch (error) {
      server.log.error(error);
      return reply.status(400).send({ error: "Invalid fact data" });
    }
  });

  /**
   * Delete a memory fact
   * DELETE /projects/:id/memory/facts/:factId
   */
  await server.delete(
    "/projects/:id/memory/facts/:factId",
    async (request, reply) => {
      try {
        const user = request.user as { sub: string };
        const { id, factId } = request.params as { id: string; factId: string };

        const [project] = await db
          .select()
          .from(projects)
          .where(eq(projects.id, id))
          .limit(1);

        if (!project) {
          return reply.status(404).send({ error: "Project not found" });
        }
        if (project.userId !== user.sub) {
          return reply.status(403).send({ error: "Forbidden" });
        }

        const memory = normalizeProjectMemory(project.memory);
        memory.facts = memory.facts.filter((f) => f.id !== factId);

        const [updated] = await db
          .update(projects)
          .set({ memory, updatedAt: new Date() })
          .where(eq(projects.id, id))
          .returning();

        return reply.send({ memory: updated.memory });
      } catch (error) {
        server.log.error(error);
        return reply.status(500).send({ error: "Internal server error" });
      }
    },
  );

  /**
   * Replace constraints / stack / preferences on memory
   * PUT /projects/:id/memory
   */
  await server.put("/projects/:id/memory", async (request, reply) => {
    try {
      const user = request.user as { sub: string };
      const { id } = request.params as { id: string };
      const body = memorySchema.parse(request.body) ?? emptyProjectMemory();

      const [project] = await db
        .select()
        .from(projects)
        .where(eq(projects.id, id))
        .limit(1);

      if (!project) {
        return reply.status(404).send({ error: "Project not found" });
      }
      if (project.userId !== user.sub) {
        return reply.status(403).send({ error: "Forbidden" });
      }

      const existing = normalizeProjectMemory(project.memory);
      const incoming = normalizeProjectMemory(body);
      const merged: ProjectMemory = {
        schema: 1,
        facts: incoming.facts.length ? incoming.facts : existing.facts,
        constraints: incoming.constraints,
        stack: incoming.stack,
        preferences: incoming.preferences,
      };

      const [updated] = await db
        .update(projects)
        .set({ memory: merged, updatedAt: new Date() })
        .where(eq(projects.id, id))
        .returning();

      return reply.send({ memory: updated.memory });
    } catch (error) {
      server.log.error(error);
      return reply.status(400).send({ error: "Invalid memory data" });
    }
  });

  /**
   * Start generation from a project (loads memory from DB)
   * POST /projects/:id/generate
   */
  await server.post("/projects/:id/generate", async (request, reply) => {
    try {
      const user = request.user as { sub: string };
      const { id } = request.params as { id: string };
      const body = generateSchema.parse(request.body ?? {});

      const [project] = await db
        .select()
        .from(projects)
        .where(eq(projects.id, id))
        .limit(1);

      if (!project) {
        return reply.status(404).send({ error: "Project not found" });
      }
      if (project.userId !== user.sub) {
        return reply.status(403).send({ error: "Forbidden" });
      }

      const memory = normalizeProjectMemory(project.memory);
      const isFirstGeneration = (project.generationCount || 0) === 0;

      const jobId = await orchestrator.startGeneration({
        projectId: project.id,
        userId: user.sub,
        projectName: project.title,
        // Always feed the full original brief to agents, even after
        // `description` has been shortened for display.
        projectDescription: project.prompt || project.description,
        techPreferences: (project.techPreferences as Record<string, unknown>) || {},
        memory,
        scaleTarget: project.scaleTarget || "medium",
        aiProvider: body.aiProvider,
        aiModel: body.aiModel,
        generationOptions: body.generationOptions,
        enabledAgents: body.enabledAgents,
        agentModels: body.agentModels,
        apiKey: body.apiKey,
        backfillDescriptionOnAnalyzer: isFirstGeneration,
      });

      return reply.status(201).send({ jobId, success: true });
    } catch (error) {
      if (error instanceof GenerationAlreadyRunningError) {
        return reply.status(409).send({ error: error.message });
      }
      if (error instanceof z.ZodError || error instanceof InvalidGenerationSelectionError) {
        return reply.status(400).send({ error: "Invalid generation options. Choose valid agents and models." });
      }
      server.log.error(error);
      return reply.status(500).send({
        error: error instanceof Error ? error.message : "Internal server error",
      });
    }
  });

  await server.delete("/projects/:id", async (request, reply) => {
    try {
      const user = request.user as { sub: string };
      const { id } = request.params as { id: string };

      const [project] = await db
        .select({ userId: projects.userId })
        .from(projects)
        .where(eq(projects.id, id))
        .limit(1);

      if (!project) {
        return reply.status(404).send({ error: "Project not found" });
      }

      if (project.userId !== user.sub) {
        return reply.status(403).send({ error: "Forbidden" });
      }

      const exportFiles = await db.transaction(async (tx) => {
        // Find associated generation jobs
        const jobs = await tx
          .select({ id: generationJobs.id })
          .from(generationJobs)
          .where(eq(generationJobs.projectId, id));
        const jobIds = jobs.map((j) => j.id);

        // Find associated share links
        const shares = await tx
          .select({ id: shareLinks.id })
          .from(shareLinks)
          .where(eq(shareLinks.projectId, id));
        const shareIds = shares.map((s) => s.id);

        // 1. Delete share access logs for share links
        if (shareIds.length > 0) {
          await tx.delete(shareAccess).where(inArray(shareAccess.shareLinkId, shareIds));
        }

        // 2. Delete share links
        await tx.delete(shareLinks).where(eq(shareLinks.projectId, id));

        // 3. Delete export jobs. Remove their local files only after commit.
        const exports = await tx.delete(exportJobs).where(eq(exportJobs.projectId, id))
          .returning({ filePath: exportJobs.filePath });

        // 4. Delete generated documents (matching projectId OR jobId)
        if (jobIds.length > 0) {
          await tx
            .delete(documents)
            .where(or(eq(documents.projectId, id), inArray(documents.jobId, jobIds)));
        } else {
          await tx.delete(documents).where(eq(documents.projectId, id));
        }

        // 5. Delete agent executions for generation jobs
        if (jobIds.length > 0) {
          await tx.delete(agentExecutions).where(inArray(agentExecutions.jobId, jobIds));
        }

        // 6. Delete generation jobs
        await tx.delete(generationJobs).where(eq(generationJobs.projectId, id));

        // 7. Delete the project record itself
        await tx.delete(projects).where(eq(projects.id, id));
        return exports;
      });
      for (const { filePath } of exportFiles) {
        if (filePath) await removeLocalExportFile(filePath).catch(() => server.log.warn("Could not remove deleted project export"));
      }

      return reply.send({ success: true });
    } catch (error) {
      server.log.error(error);
      const detail = error instanceof Error ? error.message : "Internal server error";
      return reply.status(500).send({ error: "Failed to delete project", details: detail });
    }
  });
}
