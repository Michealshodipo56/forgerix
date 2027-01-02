import { eq, and, desc, inArray, sql } from "drizzle-orm";

import { db } from "../../db";
import { generationJobs, projects } from "../../db/schema";

import { recordGenerationNotification } from "../notifications/inbox";

import type { AgentType, JobStatus, ProjectContext } from "./types";

export interface CreateJobInput {
  projectId: string;
  context: ProjectContext;
  aiProvider: string;
  aiModel?: string;
}

export interface UpdateJobInput {
  status?: JobStatus;
  currentAgent?: AgentType;
  completedAgents?: AgentType[];
  failedAgents?: AgentType[];
  context?: ProjectContext;
  totalTokens?: number;
  retryCount?: number;
  errorMessage?: string;
  startedAt?: Date;
  completedAt?: Date;
}

/**
 * Queue Manager
 * Manages generation job lifecycle and queue operations
 */
export class GenerationAlreadyRunningError extends Error {}

export class QueueManager {
  /**
   * Create a new generation job
   */
  async createJob(input: CreateJobInput) {
    return db.transaction(async tx => {
      // Serialize generation starts for the same project across requests/hosts.
      const [project] = await tx.select({ id: projects.id }).from(projects)
        .where(eq(projects.id, input.projectId)).for("update");
      if (!project) throw new Error("Project no longer exists.");
      const [active] = await tx.select({ id: generationJobs.id }).from(generationJobs)
        .where(and(eq(generationJobs.projectId, input.projectId), inArray(generationJobs.status, ["queued", "running"]))).limit(1);
      if (active) throw new GenerationAlreadyRunningError("A generation is already running for this project.");
      const [job] = await tx.insert(generationJobs).values({
        projectId: input.projectId,
        status: "queued",
        context: input.context as any,
        aiProvider: input.aiProvider,
        aiModel: input.aiModel,
        completedAgents: [],
        failedAgents: [],
        totalTokens: 0,
        retryCount: 0,
      }).returning();
      await tx.update(projects).set({
        status: "generating",
        generationCount: sql`coalesce(${projects.generationCount}, 0) + 1`,
        updatedAt: new Date(),
      }).where(eq(projects.id, input.projectId));
      return job;
    });
  }

  /**
   * Get job by ID
   */
  async getJob(jobId: string) {
    const [job] = await db
      .select()
      .from(generationJobs)
      .where(eq(generationJobs.id, jobId))
      .limit(1);

    return job;
  }

  /**
   * Get the most recent job for a project (any status), used to reuse
   * previously-generated agent outputs when scoping a regeneration to a
   * subset of agents.
   */
  async getLatestJobForProject(projectId: string) {
    const [job] = await db
      .select()
      .from(generationJobs)
      .where(eq(generationJobs.projectId, projectId))
      .orderBy(desc(generationJobs.createdAt))
      .limit(1);

    return job;
  }

  /**
   * Get active job for project
   */
  async getActiveJobForProject(projectId: string) {
    const [job] = await db
      .select()
      .from(generationJobs)
      .where(
        and(
          eq(generationJobs.projectId, projectId),
          inArray(generationJobs.status, ["queued", "running"])
        )
      )
      .limit(1);

    return job;
  }

  /**
   * Update job
   */
  async updateJob(jobId: string, updates: UpdateJobInput) {
    const [updatedJob] = await db
      .update(generationJobs)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(and(eq(generationJobs.id, jobId), inArray(generationJobs.status, ["queued", "running"])))
      .returning();

    return updatedJob;
  }

  /**
   * Mark job as running
   */
  async startJob(jobId: string) {
    const [job] = await db.update(generationJobs).set({
      status: "running", startedAt: new Date(), updatedAt: new Date(),
    }).where(and(eq(generationJobs.id, jobId), eq(generationJobs.status, "queued"))).returning();
    return job;
  }

  private async finishJob(jobId: string, projectId: string, status: "completed" | "failed" | "cancelled", errorMessage?: string) {
    return db.transaction(async tx => {
      await tx.select({ id: projects.id }).from(projects).where(eq(projects.id, projectId)).for("update");
      const [job] = await tx.update(generationJobs).set({
        status, completedAt: new Date(), updatedAt: new Date(),
        ...(errorMessage ? { errorMessage } : {}),
      }).where(and(eq(generationJobs.id, jobId), eq(generationJobs.projectId, projectId),
        inArray(generationJobs.status, ["queued", "running"]))).returning();
      if (!job) return undefined; // Never overwrite a terminal/cancelled job.
      await tx.update(projects).set({
        status: status === "cancelled" ? "draft" : status,
        updatedAt: new Date(),
      }).where(eq(projects.id, projectId));
      return job;
    });
  }

  async completeJob(jobId: string, projectId: string) {
    const job = await this.finishJob(jobId, projectId, "completed");
    if (job) await this.notifyGeneration(job, "completed");
    return job;
  }

  async failJob(jobId: string, projectId: string, errorMessage: string) {
    const job = await this.finishJob(jobId, projectId, "failed", errorMessage);
    if (job) await this.notifyGeneration(job, "failed");
    return job;
  }

  private async notifyGeneration(
    job: typeof generationJobs.$inferSelect | undefined,
    status: "completed" | "failed",
  ) {
    const userId = (job?.context as Partial<ProjectContext> | null)?.userId;
    if (!job || !userId) return;
    try {
      await recordGenerationNotification({
        jobId: job.id,
        projectId: job.projectId,
        userId,
        status,
      });
    } catch (error) {
      // An inbox delivery issue must not change the terminal generation status.
      console.warn("[notifications] Could not record generation result", {
        jobId: job.id,
        errorType: error instanceof Error ? error.name : "UnknownError",
      });
    }
  }

  /**
   * Cancel job
   */
  async cancelJob(jobId: string, projectId: string) {
    return this.finishJob(jobId, projectId, "cancelled");
  }

  /**
   * Add completed agent
   */
  async addCompletedAgent(jobId: string, agentType: AgentType) {
    const job = await this.getJob(jobId);
    if (!job) {
      throw new Error("Job not found");
    }

    const completedAgents = (job.completedAgents as AgentType[]) || [];
    if (!completedAgents.includes(agentType)) {
      completedAgents.push(agentType);
    }

    return this.updateJob(jobId, {
      completedAgents,
      currentAgent: undefined,
    });
  }

  /**
   * Add failed agent
   */
  async addFailedAgent(jobId: string, agentType: AgentType) {
    const job = await this.getJob(jobId);
    if (!job) {
      throw new Error("Job not found");
    }

    const failedAgents = (job.failedAgents as AgentType[]) || [];
    if (!failedAgents.includes(agentType)) {
      failedAgents.push(agentType);
    }

    return this.updateJob(jobId, {
      failedAgents,
    });
  }

  /**
   * Set current agent
   */
  async setCurrentAgent(jobId: string, agentType: AgentType) {
    return this.updateJob(jobId, {
      currentAgent: agentType,
    });
  }

  /**
   * Update context
   */
  async updateContext(jobId: string, context: ProjectContext) {
    return this.updateJob(jobId, { context });
  }

  /**
   * Add tokens to total
   */
  async addTokens(jobId: string, tokens: number) {
    const job = await this.getJob(jobId);
    if (!job) {
      throw new Error("Job not found");
    }

    const totalTokens = (job.totalTokens || 0) + tokens;
    return this.updateJob(jobId, { totalTokens });
  }

  /**
   * Increment retry count
   */
  async incrementRetry(jobId: string) {
    const job = await this.getJob(jobId);
    if (!job) {
      throw new Error("Job not found");
    }

    const retryCount = (job.retryCount || 0) + 1;
    return this.updateJob(jobId, { retryCount });
  }
}

export const queueManager = new QueueManager();
