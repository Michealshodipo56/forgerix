import { and, desc, eq, gte, sql } from "drizzle-orm";
import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";

import { db } from "../db";
import { agentExecutions, generationJobs, projects } from "../db/schema";
import { verifyNeonAuthToken } from "../lib/auth/neon-auth";
import { agentExecutionTracker } from "../services/pipeline/agent-execution-tracker";
import { agentScheduler } from "../services/pipeline/agent-scheduler";
import { orchestrator } from "../services/pipeline/orchestrator";
import { queueManager } from "../services/pipeline/queue-manager";

/**
 * Verifies the requesting user owns the project a generation job belongs to.
 * Throws (caller should reply 404/403 accordingly) rather than returning a
 * boolean, so every route handles it the same way.
 */
async function assertJobOwnership(jobId: string, userId: string): Promise<void> {
  const job = await queueManager.getJob(jobId);
  if (!job) {
    throw new JobNotFoundError();
  }
  const [project] = await db
    .select({ userId: projects.userId })
    .from(projects)
    .where(eq(projects.id, job.projectId))
    .limit(1);
  if (!project || project.userId !== userId) {
    throw new JobForbiddenError();
  }
}

class JobNotFoundError extends Error {}
class JobForbiddenError extends Error {}
class AuthError extends Error {}

async function requireAuth(request: FastifyRequest): Promise<{ sub: string }> {
  try {
    await request.jwtVerify();
  } catch {
    throw new AuthError();
  }
  return request.user as { sub: string };
}

function sendJobError(reply: FastifyReply, error: unknown): FastifyReply {
  if (error instanceof AuthError) {
    return reply.code(401).send({ success: false, error: "Unauthorized" });
  }
  if (error instanceof JobNotFoundError) {
    return reply.code(404).send({ success: false, error: "Job not found" });
  }
  if (error instanceof JobForbiddenError) {
    return reply.code(403).send({ success: false, error: "Forbidden" });
  }
  return reply.code(500).send({
    success: false,
    error: error instanceof Error ? error.message : "Internal server error",
  });
}

export default async function generationRoutes(server: FastifyInstance) {

  // Account-wide execution history. All rows are scoped to the authenticated project owner.
  await server.get("/generation/activity", async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = await requireAuth(request);
      const { period = "week" } = request.query as { period?: string };
      if (!["week", "month", "year"].includes(period)) {
        return reply.code(400).send({ success: false, error: "Invalid activity period" });
      }
      const now = new Date();
      const since = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
      if (period === "year") { since.setUTCDate(1); since.setUTCMonth(since.getUTCMonth() - 11); }
      else since.setUTCDate(since.getUTCDate() - (period === "month" ? 29 : 6));
      const where = and(eq(projects.userId, user.sub), gte(agentExecutions.createdAt, since));
      const status = sql<string>`case when ${agentExecutions.status} in ('completed','failed') then ${agentExecutions.status}::text when ${generationJobs.status} in ('completed','failed','cancelled') then 'interrupted' else ${agentExecutions.status}::text end`;
      const day = sql<string>`to_char(${agentExecutions.createdAt} at time zone 'UTC', 'YYYY-MM-DD')`;
      const tokens = sql<number>`coalesce(sum(${agentExecutions.tokensUsed}),0)`.mapWith(Number);
      const count = sql<number>`count(*)`.mapWith(Number);
      const tasks = sql<number>`count(*) filter (where ${agentExecutions.status} = 'completed')`.mapWith(Number);
      const duration = sql<number | null>`avg(extract(epoch from (${agentExecutions.completedAt} - ${agentExecutions.startedAt})) * 1000) filter (where ${agentExecutions.status} = 'completed' and ${agentExecutions.completedAt} >= ${agentExecutions.startedAt})`;
      const [daily, breakdown, recent, totals] = await Promise.all([
        db.select({ date: day, tokens, tasks }).from(agentExecutions)
          .innerJoin(generationJobs, eq(agentExecutions.jobId, generationJobs.id))
          .innerJoin(projects, eq(generationJobs.projectId, projects.id)).where(where).groupBy(day).orderBy(day),
        db.select({ agent: agentExecutions.agentType, status, count, tokens }).from(agentExecutions)
          .innerJoin(generationJobs, eq(agentExecutions.jobId, generationJobs.id))
          .innerJoin(projects, eq(generationJobs.projectId, projects.id)).where(where).groupBy(agentExecutions.agentType, status),
        db.select({ id: agentExecutions.id, projectId: projects.id, projectName: projects.title, agent: agentExecutions.agentType, status, model: agentExecutions.aiModel, provider: agentExecutions.aiProvider, tokens: agentExecutions.tokensUsed, startedAt: agentExecutions.startedAt, completedAt: agentExecutions.completedAt, createdAt: agentExecutions.createdAt }).from(agentExecutions)
          .innerJoin(generationJobs, eq(agentExecutions.jobId, generationJobs.id))
          .innerJoin(projects, eq(generationJobs.projectId, projects.id)).where(where).orderBy(desc(agentExecutions.createdAt)).limit(50),
        db.select({ count, tokens, tasks, averageDurationMs: duration }).from(agentExecutions)
          .innerJoin(generationJobs, eq(agentExecutions.jobId, generationJobs.id))
          .innerJoin(projects, eq(generationJobs.projectId, projects.id)).where(where),
      ]);
      void reply.header("Cache-Control", "private, no-store");
      return reply.send({ success: true, data: { since: since.toISOString(), asOf: now.toISOString(), daily, breakdown: breakdown.map(row => ({ ...row, name: agentScheduler.getAgentDisplayName(row.agent) })), recent: recent.map(row => ({ ...row, name: agentScheduler.getAgentDisplayName(row.agent) })), totals: { ...totals[0], averageDurationMs: totals[0]?.averageDurationMs == null ? null : Number(totals[0].averageDurationMs) } } });
    } catch (error) {
      if (error instanceof AuthError) return reply.code(401).send({ success: false, error: "Unauthorized" });
      server.log.error({ code: (error as { code?: string })?.code }, "Could not load agent activity");
      return reply.code(500).send({ success: false, error: "Unable to load agent activity" });
    }
  });

  // Each job route verifies ownership. Current clients send bearer auth for
  // streaming as well; query tokens remain temporarily compatible with old clients.

  /**
   * Get generation job status
   * GET /api/v1/generation/:jobId/status
   */
  await server.get("/generation/:jobId/status", async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = await requireAuth(request);
      const { jobId } = request.params as { jobId: string };
      await assertJobOwnership(jobId, user.sub);

      const status = await orchestrator.getJobStatus(jobId);
      if (!status) {
        return reply.code(404).send({ success: false, error: "Job not found" });
      }

      return reply.send({ success: true, data: status });
    } catch (error) {
      if (!(error instanceof AuthError || error instanceof JobNotFoundError || error instanceof JobForbiddenError)) {
        server.log.error(error);
      }
      return sendJobError(reply, error);
    }
  });

  /**
   * Stream generation progress via Server-Sent Events (SSE).
   * Current clients send an Authorization header, never a credential in the URL.
   */
  await server.get("/generation/:jobId/progress", async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { jobId } = request.params as { jobId: string };
      const { token } = request.query as { token?: string };
      if (!request.headers.authorization && !token) throw new AuthError();
      const user = request.headers.authorization ? await requireAuth(request) : await verifyNeonAuthToken(token ?? "");
      await assertJobOwnership(jobId, user.sub);
      const initialStatus = await orchestrator.getJobStatus(jobId);
      if (!initialStatus) return reply.code(404).send({ success: false, error: "Job not found" });

      // Fastify's CORS hook has already set the allowed origin. Preserve its
      // headers while hijacking the response for a long-lived raw stream.
      void reply.header("Content-Type", "text/event-stream; charset=utf-8");
      void reply.header("Cache-Control", "private, no-store");
      void reply.header("X-Accel-Buffering", "no");
      const headers = reply.getHeaders();
      void reply.hijack();
      for (const [name, value] of Object.entries(headers)) {
        if (value !== undefined) reply.raw.setHeader(name, value);
      }
      reply.raw.writeHead(200);
      reply.raw.write(`data: ${JSON.stringify(initialStatus)}\n\n`);
      const terminal = (status: string) => ["completed", "failed", "cancelled"].includes(status);
      if (terminal(initialStatus.status)) {
        reply.raw.end();
        return;
      }

      const unsubscribe = orchestrator.subscribeToProgress(jobId, (update) => {
        if (reply.raw.destroyed || reply.raw.writableEnded) return;
        reply.raw.write(`data: ${JSON.stringify(update)}\n\n`);
        if (terminal(update.status)) reply.raw.end();
      });
      reply.raw.once("close", unsubscribe);
      reply.raw.once("finish", unsubscribe);
    } catch (error) {
      if (!(error instanceof AuthError || error instanceof JobNotFoundError || error instanceof JobForbiddenError)) {
        server.log.warn("Unable to open authorized generation stream");
      }
      if (reply.sent) return;
      return sendJobError(reply, error instanceof JobForbiddenError || error instanceof JobNotFoundError ? error : new AuthError());
    }
  });

  /**
   * Cancel a generation job
   * POST /api/v1/generation/:jobId/cancel
   */
  await server.post("/generation/:jobId/cancel", async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = await requireAuth(request);
      const { jobId } = request.params as { jobId: string };
      await assertJobOwnership(jobId, user.sub);

      await orchestrator.cancelJob(jobId);

      return reply.send({ success: true, message: "Job cancelled successfully" });
    } catch (error) {
      if (!(error instanceof AuthError || error instanceof JobNotFoundError || error instanceof JobForbiddenError)) {
        server.log.error(error);
      }
      return sendJobError(reply, error);
    }
  });

  /**
   * Get execution logs for a job
   * GET /api/v1/generation/:jobId/logs
   */
  await server.get("/generation/:jobId/logs", async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = await requireAuth(request);
      const { jobId } = request.params as { jobId: string };
      await assertJobOwnership(jobId, user.sub);

      const executions = await agentExecutionTracker.getExecutionsForJob(jobId);
      const statistics = await agentExecutionTracker.getJobStatistics(jobId);

      const logs = executions.map((exec) => ({
        id: exec.id,
        agent: exec.agentType,
        agentName: agentScheduler.getAgentDisplayName(exec.agentType),
        status: exec.status,
        aiProvider: exec.aiProvider,
        aiModel: exec.aiModel,
        tokensUsed: exec.tokensUsed,
        retryCount: exec.retryCount,
        errorMessage: exec.errorMessage,
        validationErrors: exec.validationErrors,
        startedAt: exec.startedAt,
        completedAt: exec.completedAt,
        duration: exec.startedAt && exec.completedAt
          ? new Date(exec.completedAt).getTime() - new Date(exec.startedAt).getTime()
          : null,
      }));

      return reply.send({ success: true, data: { logs, statistics } });
    } catch (error) {
      if (!(error instanceof AuthError || error instanceof JobNotFoundError || error instanceof JobForbiddenError)) {
        server.log.error(error);
      }
      return sendJobError(reply, error);
    }
  });

  /**
   * Get all agents and their status for a job
   * GET /api/v1/generation/:jobId/agents
   */
  await server.get("/generation/:jobId/agents", async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = await requireAuth(request);
      const { jobId } = request.params as { jobId: string };
      await assertJobOwnership(jobId, user.sub);

      const job = await queueManager.getJob(jobId);
      if (!job) {
        return reply.code(404).send({ success: false, error: "Job not found" });
      }

      const completedAgents = (job.completedAgents as string[]) || [];
      const failedAgents = (job.failedAgents as string[]) || [];
      const allAgents = agentScheduler.getAllAgents();

      const agentsStatus = allAgents.map((agent) => {
        let status: "waiting" | "completed" | "failed" | "running" = "waiting";

        if (completedAgents.includes(agent)) {
          status = "completed";
        } else if (failedAgents.includes(agent)) {
          status = "failed";
        } else if (job.currentAgent === agent) {
          status = "running";
        }

        return {
          type: agent,
          name: agentScheduler.getAgentDisplayName(agent),
          status,
          dependencies: agentScheduler.getAgentDependencies(agent),
        };
      });

      return reply.send({
        success: true,
        data: {
          agents: agentsStatus,
          progress: agentScheduler.getProgress(completedAgents as any),
        },
      });
    } catch (error) {
      if (!(error instanceof AuthError || error instanceof JobNotFoundError || error instanceof JobForbiddenError)) {
        server.log.error(error);
      }
      return sendJobError(reply, error);
    }
  });
}
