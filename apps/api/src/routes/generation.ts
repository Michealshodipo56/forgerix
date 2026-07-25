import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";

import { agentExecutionTracker } from "../services/pipeline/agent-execution-tracker";
import { agentScheduler } from "../services/pipeline/agent-scheduler";
import { orchestrator } from "../services/pipeline/orchestrator";
import type { StartGenerationInput } from "../services/pipeline/orchestrator";
import { queueManager } from "../services/pipeline/queue-manager";

const startGenerationSchema = z.object({
  projectId: z.string().uuid(),
  projectName: z.string().min(1),
  projectDescription: z.string().min(10),
  techPreferences: z.record(z.any()).optional(),
  memory: z
    .object({
      schema: z.literal(1).optional(),
      facts: z
        .array(
          z.object({
            id: z.string().optional(),
            content: z.string(),
            tags: z.array(z.string()).optional(),
            createdAt: z.number().optional(),
          }),
        )
        .optional(),
      constraints: z.array(z.string()).optional(),
      stack: z.array(z.string()).optional(),
      preferences: z.record(z.string()).optional(),
    })
    .optional(),
  scaleTarget: z.enum(["small", "medium", "large", "enterprise"]).optional(),
  aiProvider: z.string(),
  aiModel: z.string().optional(),
  generationOptions: z.record(z.any()).optional(),
});

export default async function generationRoutes(server: FastifyInstance) {
  /**
   * Start a new generation pipeline
   * POST /api/v1/generation/start
   */
  await server.post("/generation/start", async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      // TODO: Add authentication
      // const userId = request.user.id;

      const body = startGenerationSchema.parse(request.body);

      const input: StartGenerationInput = {
        projectId: body.projectId,
        projectName: body.projectName,
        projectDescription: body.projectDescription,
        techPreferences: body.techPreferences,
        memory: body.memory as StartGenerationInput["memory"],
        scaleTarget: body.scaleTarget,
        aiProvider: body.aiProvider,
        aiModel: body.aiModel,
        generationOptions: body.generationOptions,
        userId: "temp-user-id", // TODO: Get from auth
      };

      const jobId = await orchestrator.startGeneration(input);

      return reply.code(201).send({
        success: true,
        data: { jobId },
      });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.code(400).send({
          success: false,
          error: "Validation error",
          details: error.errors,
        });
      }

      server.log.error(error);
      return reply.code(500).send({
        success: false,
        error: error instanceof Error ? error.message : "Internal server error",
      });
    }
  });

  /**
   * Get generation job status
   * GET /api/v1/generation/:jobId/status
   */
  await server.get("/generation/:jobId/status", async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { jobId } = request.params as { jobId: string };

      const status = await orchestrator.getJobStatus(jobId);
      
      if (!status) {
        return reply.code(404).send({
          success: false,
          error: "Job not found",
        });
      }

      return reply.send({
        success: true,
        data: status,
      });
    } catch (error) {
      server.log.error(error);
      return reply.code(500).send({
        success: false,
        error: error instanceof Error ? error.message : "Internal server error",
      });
    }
  });

  /**
   * Stream generation progress via Server-Sent Events (SSE)
   * GET /api/v1/generation/:jobId/progress
   */
  await server.get("/generation/:jobId/progress", async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { jobId } = request.params as { jobId: string };

      // Check if job exists
      const job = await queueManager.getJob(jobId);
      if (!job) {
        return reply.code(404).send({
          success: false,
          error: "Job not found",
        });
      }

      // Set SSE headers
      reply.raw.writeHead(200, {
        "Content-Type": "text/event-stream",
        "Cache-Control": "no-cache",
        "Connection": "keep-alive",
        "Access-Control-Allow-Origin": "*",
      });

      // Send initial status
      const initialStatus = await orchestrator.getJobStatus(jobId);
      if (initialStatus) {
        reply.raw.write(`data: ${JSON.stringify(initialStatus)}\n\n`);
      }

      // Subscribe to progress updates
      const unsubscribe = orchestrator.subscribeToProgress(jobId, (update) => {
        reply.raw.write(`data: ${JSON.stringify(update)}\n\n`);

        // Close connection if job is complete or failed
        if (update.status === "completed" || update.status === "failed" || update.status === "cancelled") {
          reply.raw.end();
        }
      });

      // Handle client disconnect
      request.raw.on("close", () => {
        unsubscribe();
      });

    } catch (error) {
      server.log.error(error);
      return reply.code(500).send({
        success: false,
        error: error instanceof Error ? error.message : "Internal server error",
      });
    }
  });

  /**
   * Cancel a generation job
   * POST /api/v1/generation/:jobId/cancel
   */
  await server.post("/generation/:jobId/cancel", async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { jobId } = request.params as { jobId: string };

      await orchestrator.cancelJob(jobId);

      return reply.send({
        success: true,
        message: "Job cancelled successfully",
      });
    } catch (error) {
      server.log.error(error);
      return reply.code(500).send({
        success: false,
        error: error instanceof Error ? error.message : "Internal server error",
      });
    }
  });

  /**
   * Get execution logs for a job
   * GET /api/v1/generation/:jobId/logs
   */
  await server.get("/generation/:jobId/logs", async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { jobId } = request.params as { jobId: string };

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

      return reply.send({
        success: true,
        data: {
          logs,
          statistics,
        },
      });
    } catch (error) {
      server.log.error(error);
      return reply.code(500).send({
        success: false,
        error: error instanceof Error ? error.message : "Internal server error",
      });
    }
  });

  /**
   * Get all agents and their status for a job
   * GET /api/v1/generation/:jobId/agents
   */
  await server.get("/generation/:jobId/agents", async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { jobId } = request.params as { jobId: string };

      const job = await queueManager.getJob(jobId);
      if (!job) {
        return reply.code(404).send({
          success: false,
          error: "Job not found",
        });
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
      server.log.error(error);
      return reply.code(500).send({
        success: false,
        error: error instanceof Error ? error.message : "Internal server error",
      });
    }
  });
}
