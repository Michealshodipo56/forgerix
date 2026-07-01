import { eq } from "drizzle-orm";
import { db } from "../../db";
import { agentExecutions } from "../../db/schema";
import type { AgentType, AgentStatus } from "./types";

export interface CreateAgentExecutionInput {
  jobId: string;
  agentType: AgentType;
  aiProvider: string;
  aiModel?: string;
}

export interface UpdateAgentExecutionInput {
  status?: AgentStatus;
  tokensUsed?: number;
  retryCount?: number;
  errorMessage?: string;
  validationErrors?: string[];
  output?: any;
  startedAt?: Date;
  completedAt?: Date;
}

/**
 * Agent Execution Tracker
 * Tracks individual agent execution state and metrics
 */
export class AgentExecutionTracker {
  /**
   * Create agent execution record
   */
  async createExecution(input: CreateAgentExecutionInput) {
    const [execution] = await db
      .insert(agentExecutions)
      .values({
        jobId: input.jobId,
        agentType: input.agentType,
        status: "waiting",
        aiProvider: input.aiProvider,
        aiModel: input.aiModel,
        tokensUsed: 0,
        retryCount: 0,
        validationErrors: [],
      })
      .returning();

    return execution;
  }

  /**
   * Get execution by ID
   */
  async getExecution(executionId: string) {
    const [execution] = await db
      .select()
      .from(agentExecutions)
      .where(eq(agentExecutions.id, executionId))
      .limit(1);

    return execution;
  }

  /**
   * Get all executions for job
   */
  async getExecutionsForJob(jobId: string) {
    return db
      .select()
      .from(agentExecutions)
      .where(eq(agentExecutions.jobId, jobId))
      .orderBy(agentExecutions.createdAt);
  }

  /**
   * Update execution
   */
  async updateExecution(executionId: string, updates: UpdateAgentExecutionInput) {
    const [updated] = await db
      .update(agentExecutions)
      .set({
        ...updates,
        updatedAt: new Date(),
      })
      .where(eq(agentExecutions.id, executionId))
      .returning();

    return updated;
  }

  /**
   * Mark execution as scheduled
   */
  async scheduleExecution(executionId: string) {
    return this.updateExecution(executionId, {
      status: "scheduled",
    });
  }

  /**
   * Mark execution as running
   */
  async startExecution(executionId: string) {
    return this.updateExecution(executionId, {
      status: "running",
      startedAt: new Date(),
    });
  }

  /**
   * Mark execution as generating
   */
  async markGenerating(executionId: string) {
    return this.updateExecution(executionId, {
      status: "generating",
    });
  }

  /**
   * Mark execution as validating
   */
  async markValidating(executionId: string) {
    return this.updateExecution(executionId, {
      status: "validating",
    });
  }

  /**
   * Mark execution as completed
   */
  async completeExecution(
    executionId: string,
    output: any,
    tokensUsed: number = 0
  ) {
    return this.updateExecution(executionId, {
      status: "completed",
      output,
      tokensUsed,
      completedAt: new Date(),
    });
  }

  /**
   * Mark execution as failed
   */
  async failExecution(executionId: string, errorMessage: string) {
    return this.updateExecution(executionId, {
      status: "failed",
      errorMessage,
      completedAt: new Date(),
    });
  }

  /**
   * Add validation errors
   */
  async addValidationErrors(executionId: string, errors: string[]) {
    const execution = await this.getExecution(executionId);
    if (!execution) {
      throw new Error("Execution not found");
    }

    const existingErrors = (execution.validationErrors as string[]) || [];
    const allErrors = [...existingErrors, ...errors];

    return this.updateExecution(executionId, {
      validationErrors: allErrors,
    });
  }

  /**
   * Increment retry count
   */
  async incrementRetry(executionId: string) {
    const execution = await this.getExecution(executionId);
    if (!execution) {
      throw new Error("Execution not found");
    }

    const retryCount = (execution.retryCount || 0) + 1;
    return this.updateExecution(executionId, { retryCount });
  }

  /**
   * Get execution statistics for job
   */
  async getJobStatistics(jobId: string) {
    const executions = await this.getExecutionsForJob(jobId);

    const totalTokens = executions.reduce(
      (sum, exec) => sum + (exec.tokensUsed || 0),
      0
    );

    const totalRetries = executions.reduce(
      (sum, exec) => sum + (exec.retryCount || 0),
      0
    );

    const statusCounts = executions.reduce(
      (counts, exec) => {
        counts[exec.status] = (counts[exec.status] || 0) + 1;
        return counts;
      },
      {} as Record<AgentStatus, number>
    );

    const totalDuration = executions
      .filter((exec) => exec.startedAt && exec.completedAt)
      .reduce((sum, exec) => {
        const duration =
          new Date(exec.completedAt!).getTime() -
          new Date(exec.startedAt!).getTime();
        return sum + duration;
      }, 0);

    return {
      totalExecutions: executions.length,
      totalTokens,
      totalRetries,
      statusCounts,
      totalDuration,
      averageDuration:
        executions.length > 0 ? totalDuration / executions.length : 0,
    };
  }
}

export const agentExecutionTracker = new AgentExecutionTracker();
