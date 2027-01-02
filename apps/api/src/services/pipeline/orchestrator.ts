import { and, eq } from "drizzle-orm";

import { db } from "../../db";
import { agentExecutions, generationJobs, projects } from "../../db/schema";
import {
  analyzerAgent,
  businessAnalysisAgent,
  prdAgent,
  userStoriesAgent,
  architectureAgent,
  databaseAgent,
  backendAgent,
  frontendAgent,
  apiAgent,
  roadmapAgent,
  promptGeneratorAgent,
  validationAgent,
} from "../agents";
import { ReviewDocumentAgent } from "../agents/review-document-agent";
import { DOCUMENT_RULE_FILES, isReviewDocumentAgent, requireDocumentRules } from "../agents/document-rules";
import { getAIProvider } from "../ai/factory";
import { resolveModelSelection } from "../ai/unified-catalog";
import { toUserFacingAIError } from "../ai/user-facing-error";
import { billingService } from "../billing";
import { documentStore } from "../documents";

import { agentExecutionTracker } from "./agent-execution-tracker";
import { planAgents, validateGenerationSelection } from "./agent-plan";
import { agentScheduler } from "./agent-scheduler";
import { contextBuilder } from "./context-builder";
import { summarizeJobProgress } from "./job-progress";
import { queueManager } from "./queue-manager";
import type { AgentType, AgentOutput, ProjectContext } from "./types";
import { MAX_RETRY_COUNT, RETRY_DELAY_MS } from "./types";

export interface StartGenerationInput {
  projectId: string;
  userId: string;
  projectName: string;
  projectDescription: string;
  techPreferences?: Record<string, unknown>;
  memory?: import("../memory/project-memory").ProjectMemory | null;
  scaleTarget?: string;
  aiProvider: string;
  aiModel?: string;
  generationOptions?: Record<string, unknown>;
  /** Agent IDs that should run. Omit to run all. */
  enabledAgents?: AgentType[];
  /** Per-agent model overrides e.g. { business_analysis: "Claude Opus 4.8" } */
  agentModels?: Partial<Record<AgentType, string>>;
  /** Optional user-provided API key (BYOK). Kept in-memory only — never written to DB. */
  apiKey?: string;
  /** When true, the analyzer's short description is written back to projects.description */
  backfillDescriptionOnAnalyzer?: boolean;
}

export type ProgressCallback = (data: ProgressUpdate) => void;

export interface ProgressUpdate {
  jobId: string;
  projectId: string;
  status: "queued" | "running" | "completed" | "failed" | "cancelled";
  currentAgent?: AgentType;
  currentAgentStatus?: "waiting" | "scheduled" | "running" | "generating" | "validating" | "completed" | "failed";
  completedAgents: AgentType[];
  failedAgents: AgentType[];
  enabledAgents?: AgentType[];
  progress: number;
  totalTokens: number;
  message?: string;
  error?: string;
  timestamp: string;
  startedAt?: string;
  updatedAt?: string;
}

/**
 * Pipeline Orchestrator
 * Coordinates the entire AI generation pipeline
 */
export class PipelineOrchestrator {
  private progressCallbacks: Map<string, ProgressCallback[]> = new Map();
  /** Per-job BYOK keys — never persisted to generation_jobs.context */
  private jobApiKeys = new Map<string, string>();

  /**
   * Start a new generation pipeline
   */
  async startGeneration(input: StartGenerationInput): Promise<string> {
    // An invalid subset must never collapse into a full generation.
    validateGenerationSelection(input.enabledAgents, input.agentModels, input.aiModel);
    // Fail closed: a denied or unavailable billing check must not start a paid job.
    const limitCheck = await billingService.checkPlanLimits(input.userId, "generation");
    if (!limitCheck.allowed) {
      throw new Error(limitCheck.reason || "Generation not allowed by plan limits");
    }

    // The enabled set mirrors the Agents-page toggles. Project Analysis is
    // added only when it does not exist yet; no disabled document is generated.
    let effectiveEnabledAgents = input.enabledAgents;
    let seedDocuments: Partial<Record<AgentType, unknown>> = {};

    if (input.enabledAgents && input.enabledAgents.length > 0) {
      const latestJob = await queueManager.getLatestJobForProject(input.projectId);
      const priorDocuments =
        ((latestJob?.context as ProjectContext | undefined)?.documents as
          | Partial<Record<AgentType, unknown>>
          | undefined) || {};

      const plan = planAgents(input.enabledAgents, priorDocuments);
      effectiveEnabledAgents = plan.enabledAgents;
      seedDocuments = plan.seedDocuments;
    }

    // Build initial context
    const context = contextBuilder.buildInitialContext({
      projectId: input.projectId,
      userId: input.userId,
      projectName: input.projectName,
      projectDescription: input.projectDescription,
      techPreferences: input.techPreferences,
      memory: input.memory,
      scaleTarget: input.scaleTarget,
      aiProvider: input.aiProvider,
      aiModel: input.aiModel,
      generationOptions: input.generationOptions,
      enabledAgents: effectiveEnabledAgents,
      agentModels: input.agentModels,
      backfillDescription: input.backfillDescriptionOnAnalyzer,
    });

    if (Object.keys(seedDocuments).length > 0) {
      context.documents = { ...context.documents, ...seedDocuments } as ProjectContext["documents"];
    }

    // Validate context
    const validation = contextBuilder.validateContext(context);
    if (!validation.valid) {
      throw new Error(`Invalid context: ${validation.errors.join(", ")}`);
    }

    // Create job
    const job = await queueManager.createJob({
      projectId: input.projectId,
      context,
      aiProvider: input.aiProvider,
      aiModel: input.aiModel,
    });

    if (!job) {
      throw new Error("Failed to create job");
    }

    if (input.apiKey?.trim()) {
      this.jobApiKeys.set(job.id, input.apiKey.trim());
    }

    // Start execution in background
    this.executeJob(job.id).catch((error) => {
      console.error(`Job ${job.id} failed:`, error);
    });

    return job.id;
  }

  /**
   * Execute a generation job
   */
  private async executeJob(jobId: string): Promise<void> {
    try {
      // Start job
      const started = await queueManager.startJob(jobId);
      if (!started) return;
      this.emitProgress(jobId, "started", "Generation started");

      let job = await queueManager.getJob(jobId);
      if (!job) {
        throw new Error("Job not found");
      }

      let context = job.context as ProjectContext;
      let lastAgentError = "";
      const resolvedModels = new Map<string, Awaited<ReturnType<typeof resolveModelSelection>>>();

      // Execute agents sequentially
      while (true) {
        if (job.status !== "running") break;
        const completedAgents = (job.completedAgents as AgentType[]) || [];
        const failedAgents = (job.failedAgents as AgentType[]) || [];

        // Get next agent — respecting enabledAgents whitelist
        // Mark disabled agents as completed so their dependents can still run
        const enabledAgents = context.enabledAgents;
        if (enabledAgents && enabledAgents.length > 0) {
          // Auto-skip all non-enabled agents by marking them completed (skip data store step)
          for (const agent of agentScheduler.getAllAgents()) {
            if (
              !enabledAgents.includes(agent) &&
              !completedAgents.includes(agent) &&
              !failedAgents.includes(agent)
            ) {
              await queueManager.addCompletedAgent(jobId, agent);
              completedAgents.push(agent);
            }
          }
        }

        // Get next agent
        const nextAgent = agentScheduler.getNextAgent(completedAgents, failedAgents);
        
        if (!nextAgent) {
          // No more agents to execute — check if enabled subset is done
          const effectiveAgents = enabledAgents && enabledAgents.length > 0
            ? enabledAgents
            : agentScheduler.getAllAgents();
          const allDone = effectiveAgents.every(
            (a) => completedAgents.includes(a) || failedAgents.includes(a)
          );
          if (allDone && failedAgents.length === 0) {
            await queueManager.completeJob(jobId, job.projectId);
            this.jobApiKeys.delete(jobId);
            this.emitProgress(jobId, "completed", "Generation completed successfully");
            break;
          } else if (allDone || failedAgents.length > 0) {
            // Some agents failed and no more can run
            const failDetail =
              lastAgentError ||
              (failedAgents.length > 0
                ? `Pipeline incomplete — failed: ${failedAgents.join(", ")}`
                : "Pipeline incomplete due to failed agents");
            await queueManager.failJob(
              jobId,
              job.projectId,
              failDetail
            );
            this.jobApiKeys.delete(jobId);
            this.emitProgress(jobId, "failed", failDetail);
            break;
          } else {
            await queueManager.failJob(
              jobId,
              job.projectId,
              "Pipeline stalled with no runnable agents",
            );
            this.jobApiKeys.delete(jobId);
            this.emitProgress(jobId, "failed", "Generation failed");
            break;
          }
        }

        // Set current agent
        if (!(await queueManager.setCurrentAgent(jobId, nextAgent))) break;
        this.emitProgress(jobId, "agent_started", `Starting ${agentScheduler.getAgentDisplayName(nextAgent)}`);

        // Execute agent
        const result = await this.executeAgent(jobId, context, nextAgent, resolvedModels);

        // A cancellation may have arrived while the provider request was in flight.
        // Do not persist returned output or start another agent in that case.
        const latest = await queueManager.getJob(jobId);
        if (!latest || latest.status !== "running") break;

        if (result.success) {
          // Complete the agent only when the document, context, execution and
          // progress commit together under the same project row lock used by
          // cancellation. A late response cannot leave a hidden execution or
          // context entry behind, even if cancellation races the write.
          const persisted = await this.persistAgentSuccess(jobId, context, nextAgent, result);
          if (!persisted) break;
          context = persisted;

          if (result.tokensUsed) {
            // Track usage for billing
            try {
              const cost = this.calculateTokenCost(context.aiProvider, context.aiModel, result.tokensUsed);
              await billingService.updateUsage(context.userId, result.tokensUsed, cost);
            } catch (billingError) {
              // Log billing error but don't fail the generation
              console.error("Failed to update billing usage:", billingError);
            }
          }

          this.emitProgress(jobId, "agent_completed", `Completed ${agentScheduler.getAgentDisplayName(nextAgent)}`);
        } else {
          // Mark agent as failed — keep going until no dependents can run
          const reason =
            result.errors?.filter(Boolean).join("; ") || "Unknown agent error";
          lastAgentError = `${agentScheduler.getAgentDisplayName(nextAgent)} failed: ${reason}`;
          await queueManager.addFailedAgent(jobId, nextAgent);
          this.emitProgress(jobId, "agent_failed", lastAgentError);
        }

        // Refresh job state
        job = await queueManager.getJob(jobId);
        if (!job) {
          throw new Error("Job not found");
        }
      }
    } catch (error) {
      this.jobApiKeys.delete(jobId);
      // Drizzle wraps PostgreSQL errors with SQL statements and parameters.
      // Never persist or stream those details to a user's browser.
      const failure = error as { message?: string; code?: string; cause?: { code?: string; message?: string } };
      const code = failure?.cause?.code ?? failure?.code;
      const missingEnum = code === "22P02" && /enum/i.test(failure?.cause?.message ?? failure?.message ?? "");
      const message = missingEnum
        ? "The database schema does not support this agent yet. The administrator must apply the pending database migration. Completed documents are retained."
        : "Generation stopped due to an internal processing error. Completed documents are retained. Retry the unfinished documents.";
      console.warn("[generation] internal failure", { jobId, code: code ?? "unknown", missingEnum });
      const job = await queueManager.getJob(jobId);
      if (job?.status === "running" || job?.status === "queued") {
        await queueManager.failJob(jobId, job.projectId, message);
        await this.emitProgress(jobId, "failed", message);
      }
    } finally {
      this.jobApiKeys.delete(jobId);
    }
  }

  private async persistAgentSuccess(
    jobId: string,
    context: ProjectContext,
    agentType: AgentType,
    result: AgentOutput,
  ): Promise<ProjectContext | null> {
    return db.transaction(async (tx) => {
      const [project] = await tx.select({ id: projects.id }).from(projects)
        .where(eq(projects.id, context.projectId)).for("update");
      if (!project) return null;
      const [job] = await tx.select().from(generationJobs).where(and(
        eq(generationJobs.id, jobId), eq(generationJobs.projectId, context.projectId),
      )).limit(1);
      if (job?.status !== "running") return null;
      const updated = contextBuilder.updateContext(context, agentType, result.data);
      await documentStore.storeAgentOutput(context.projectId, agentType, result.data,
        jobId, result.executionId, tx);
      const completedAgents = (job.completedAgents as AgentType[]) || [];
      const now = new Date();
      await tx.update(generationJobs).set({
        context: updated,
        completedAgents: [...new Set([...completedAgents, agentType])],
        currentAgent: null,
        totalTokens: (job.totalTokens ?? 0) + (result.tokensUsed ?? 0),
        updatedAt: now,
      }).where(eq(generationJobs.id, jobId));
      if (result.executionId) {
        await tx.update(agentExecutions).set({ status: "completed", output: result.data,
          tokensUsed: result.tokensUsed ?? 0, completedAt: now, updatedAt: now,
        }).where(and(eq(agentExecutions.id, result.executionId), eq(agentExecutions.jobId, jobId)));
      }
      if (agentType === "analyzer" && context.metadata?.backfillDescription) {
        const analyzer = result.data as { description?: unknown } | undefined;
        const description = typeof analyzer?.description === "string" ? analyzer.description.trim() : "";
        if (description) await tx.update(projects).set({ description: description.slice(0, 2000) })
          .where(eq(projects.id, context.projectId));
      }
      return updated;
    });
  }

  /**
   * Execute a single agent
   */
  private async executeAgent(
    jobId: string,
    context: ProjectContext,
    agentType: AgentType,
    resolvedModels: Map<string, Awaited<ReturnType<typeof resolveModelSelection>>> = new Map()
  ): Promise<AgentOutput> {
    let retryCount = 0;
    let retryAfterLength = false;

    while (retryCount < MAX_RETRY_COUNT) {
      const current = await queueManager.getJob(jobId);
      if (!current || current.status !== "running") return { success: false, errors: ["Generation is no longer running."] };
      let executionId: string | undefined;
      try {
        // Create execution tracker — use per-agent model if configured
        const selection = context.agentModels?.[agentType] ?? context.aiModel;
        const jobKey = this.jobApiKeys.get(jobId);
        const resolved = jobKey && !selection?.match(/^(account|server):/)
          ? { aiProvider: getAIProvider(context.aiProvider, jobKey), model: selection, provider: context.aiProvider }
          : await (async () => {
              const key = selection ?? "";
              const cached = resolvedModels.get(key);
              if (cached) return cached;
              const resolved = await resolveModelSelection(context.userId, selection);
              resolvedModels.set(key, resolved);
              return resolved;
            })();
        const agentModel = resolved.model;
        const execution = await agentExecutionTracker.createExecution({
          jobId,
          agentType,
          aiProvider: resolved.provider,
          aiModel: agentModel,
        });

        // Build a per-agent context that overrides the model for this agent
        const agentContext: ProjectContext = { ...context, aiProvider: resolved.provider, aiModel: agentModel };

        if (!execution) {
          throw new Error("Failed to create execution tracker");
        }
        executionId = execution.id;

        // Update status to running
        await agentExecutionTracker.updateExecution(execution.id, {
          status: "running",
          startedAt: new Date(),
        });

        // Preserve every required section, but avoid verbose repetitions and
        // use a more compact response on retry rather than repeating the same request.
        const underlying = resolved.aiProvider;
        const aiProvider: typeof underlying = {
          name: underlying.name,
          generate: async (messages, options) => {
            const activeJob = await queueManager.getJob(jobId);
            if (!activeJob || activeJob.status !== "running") {
              throw new Error("Generation is no longer running.");
            }
            return underlying.generate([
              ...messages,
              { role: "user", content: retryCount > 0
                ? "The previous attempt did not complete successfully. Produce a concise, complete answer in the exact required format. Include every mandatory heading and field. Prioritize coverage over elaboration; use short bullets and avoid repetition. Do not repeat the source documents."
                : "Be precise and economical. Include every required section and field, use concise concrete bullets, and avoid repeating upstream material." },
            ], retryAfterLength && options?.maxTokens
              ? { ...options, maxTokens: Math.max(options.maxTokens, Math.min(options.maxTokens * 2, 16384)) }
              : options);
          },
        };

        // Execute agent based on type
        let output: any;
        let tokensUsed = 0;

        const prerequisitesReady = agentScheduler.getTransitiveDependencies(agentType)
          .every((dependency) => Boolean(context.documents[dependency]));
        const reviewer = isReviewDocumentAgent(agentType) ? new ReviewDocumentAgent(agentType) : null;
        if (reviewer) {
          // These specialists must use their rules even for a single-document run.
          await agentExecutionTracker.updateExecution(execution.id, { status: "generating" });
          const reviewInput = {
            projectName: context.projectName,
            projectDescription: context.projectDescription,
            documents: context.documents,
            techPreferences: context.techPreferences,
            scaleTarget: context.scaleTarget,
          };
          output = await reviewer.execute(aiProvider, reviewInput, agentContext);
          const estimate = reviewer.getTokenEstimate(reviewInput);
          tokensUsed = output.usage?.totalTokens ?? estimate.input + estimate.output;
        } else if (agentType !== "analyzer" && !prerequisitesReady) {
          // Write an enabled document directly from the idea and available
          // analysis when its usual prerequisites were toggled off.
          await agentExecutionTracker.updateExecution(execution.id, { status: "generating" });
          const response = await aiProvider.generate([
            { role: "system", content: DOCUMENT_RULE_FILES[agentType] ? requireDocumentRules(agentType) : `You are an expert product and software architect. Write only the requested ${agentScheduler.getAgentDisplayName(agentType)} document in comprehensive Markdown. Do not generate other documents.` },
            { role: "user", content: `Project: ${context.projectName}\nIdea: ${context.projectDescription}\nAvailable upstream documents: ${JSON.stringify(Object.fromEntries(Object.entries(context.documents).map(([agent, value]) => [agent, typeof value?.rawMarkdown === "string" ? value.rawMarkdown : value])))}\nTechnology preferences: ${JSON.stringify(context.techPreferences || {})}\nWrite the ${agentScheduler.getAgentDisplayName(agentType)} with concrete, project-specific details.` },
          ], { model: agentModel, temperature: 0.5, maxTokens: 8192 });
          output = response.content;
          tokensUsed = response.usage?.totalTokens || 0;
        } else if (agentType === "analyzer") {
          // Use real Analyzer Agent
          output = await analyzerAgent.execute(
            aiProvider,
            {
              projectName: context.projectName,
              projectDescription: context.projectDescription,
              techPreferences: context.techPreferences,
              scaleTarget: context.scaleTarget,
            },
            agentContext
          );
          
          // Estimate tokens
          const estimate = analyzerAgent.getTokenEstimate({
            projectName: context.projectName,
            projectDescription: context.projectDescription,
            techPreferences: context.techPreferences,
            scaleTarget: context.scaleTarget,
          });
          tokensUsed = estimate.input + estimate.output;
        } else if (agentType === "business_analysis") {
          // Use real Business Analysis Agent
          const analyzerOutput = context.documents.analyzer;
          if (!analyzerOutput) {
            throw new Error("Analyzer output not found in context");
          }

          output = await businessAnalysisAgent.execute(
            aiProvider,
            {
              projectName: context.projectName,
              projectDescription: context.projectDescription,
              analyzerOutput,
              scaleTarget: context.scaleTarget,
            },
            agentContext
          );

          // Estimate tokens
          const estimate = businessAnalysisAgent.getTokenEstimate({
            projectName: context.projectName,
            projectDescription: context.projectDescription,
            analyzerOutput,
            scaleTarget: context.scaleTarget,
          });
          tokensUsed = estimate.input + estimate.output;
        } else if (agentType === "prd") {
          // Use real PRD Agent
          const analyzerOutput = context.documents.analyzer;
          const businessAnalysisOutput = context.documents.business_analysis;
          
          if (!analyzerOutput) {
            throw new Error("Analyzer output not found in context");
          }
          if (!businessAnalysisOutput) {
            throw new Error("Business Analysis output not found in context");
          }

          output = await prdAgent.execute(
            aiProvider,
            {
              projectName: context.projectName,
              projectDescription: context.projectDescription,
              analyzerOutput,
              businessAnalysisOutput,
            },
            agentContext
          );

          // Estimate tokens
          const estimate = prdAgent.getTokenEstimate({
            projectName: context.projectName,
            projectDescription: context.projectDescription,
            analyzerOutput,
            businessAnalysisOutput,
          });
          tokensUsed = estimate.input + estimate.output;
        } else if (agentType === "user_stories") {
          // Use real User Stories Agent
          const analyzerOutput = context.documents.analyzer;
          const businessAnalysisOutput = context.documents.business_analysis;
          const prdOutput = context.documents.prd;
          
          if (!analyzerOutput) {
            throw new Error("Analyzer output not found in context");
          }
          if (!businessAnalysisOutput) {
            throw new Error("Business Analysis output not found in context");
          }
          if (!prdOutput) {
            throw new Error("PRD output not found in context");
          }

          output = await userStoriesAgent.execute(
            aiProvider,
            {
              projectName: context.projectName,
              projectDescription: context.projectDescription,
              analyzerOutput,
              businessAnalysisOutput,
              prdOutput,
            },
            agentContext
          );

          // Estimate tokens
          const estimate = userStoriesAgent.getTokenEstimate({
            projectName: context.projectName,
            projectDescription: context.projectDescription,
            analyzerOutput,
            businessAnalysisOutput,
            prdOutput,
          });
          tokensUsed = estimate.input + estimate.output;
        } else if (agentType === "architecture") {
          // Use real Architecture Agent
          const analyzerOutput = context.documents.analyzer;
          const businessAnalysisOutput = context.documents.business_analysis;
          const prdOutput = context.documents.prd;
          const userStoriesOutput = context.documents.user_stories;
          
          if (!analyzerOutput) {
            throw new Error("Analyzer output not found in context");
          }
          if (!businessAnalysisOutput) {
            throw new Error("Business Analysis output not found in context");
          }
          if (!prdOutput) {
            throw new Error("PRD output not found in context");
          }
          if (!userStoriesOutput) {
            throw new Error("User Stories output not found in context");
          }

          output = await architectureAgent.execute(
            aiProvider,
            {
              projectName: context.projectName,
              projectDescription: context.projectDescription,
              analyzerOutput,
              businessAnalysisOutput,
              prdOutput,
              userStoriesOutput,
              scaleTarget: context.scaleTarget,
            },
            agentContext
          );

          // Estimate tokens
          const estimate = architectureAgent.getTokenEstimate({
            projectName: context.projectName,
            projectDescription: context.projectDescription,
            analyzerOutput,
            businessAnalysisOutput,
            prdOutput,
            userStoriesOutput,
            scaleTarget: context.scaleTarget,
          });
          tokensUsed = estimate.input + estimate.output;
        } else if (agentType === "database") {
          // Use real Database Agent
          const analyzerOutput = context.documents.analyzer;
          const prdOutput = context.documents.prd;
          const userStoriesOutput = context.documents.user_stories;
          const architectureOutput = context.documents.architecture;
          
          if (!analyzerOutput) {
            throw new Error("Analyzer output not found in context");
          }
          if (!prdOutput) {
            throw new Error("PRD output not found in context");
          }
          if (!userStoriesOutput) {
            throw new Error("User Stories output not found in context");
          }
          if (!architectureOutput) {
            throw new Error("Architecture output not found in context");
          }

          output = await databaseAgent.execute(
            aiProvider,
            {
              projectName: context.projectName,
              projectDescription: context.projectDescription,
              analyzerOutput,
              prdOutput,
              userStoriesOutput,
              architectureOutput,
            },
            agentContext
          );

          // Estimate tokens
          const estimate = databaseAgent.getTokenEstimate({
            projectName: context.projectName,
            projectDescription: context.projectDescription,
            analyzerOutput,
            prdOutput,
            userStoriesOutput,
            architectureOutput,
          });
          tokensUsed = estimate.input + estimate.output;
        } else if (agentType === "backend") {
          // Use real Backend Agent
          const analyzerOutput = context.documents.analyzer;
          const prdOutput = context.documents.prd;
          const architectureOutput = context.documents.architecture;
          const databaseOutput = context.documents.database;
          const userStoriesOutput = context.documents.user_stories;

          if (!analyzerOutput) {
            throw new Error("Analyzer output not found in context");
          }
          if (!prdOutput) {
            throw new Error("PRD output not found in context");
          }
          if (!architectureOutput) {
            throw new Error("Architecture output not found in context");
          }
          if (!databaseOutput) {
            throw new Error("Database output not found in context");
          }
          if (!userStoriesOutput) {
            throw new Error("User Stories output not found in context");
          }

          output = await backendAgent.execute(
            aiProvider,
            {
              projectName: context.projectName,
              projectDescription: context.projectDescription,
              analyzerOutput,
              prdOutput,
              architectureOutput,
              databaseOutput,
              userStoriesOutput,
            },
            agentContext
          );

          // Estimate tokens
          const estimate = backendAgent.getTokenEstimate({
            projectName: context.projectName,
            projectDescription: context.projectDescription,
            analyzerOutput,
            prdOutput,
            architectureOutput,
            databaseOutput,
            userStoriesOutput,
          });
          tokensUsed = estimate.input + estimate.output;
        } else if (agentType === "frontend") {
          // Use real Frontend Agent
          const analyzerOutput = context.documents.analyzer;
          const prdOutput = context.documents.prd;
          const userStoriesOutput = context.documents.user_stories;
          const architectureOutput = context.documents.architecture;
          const backendOutput = context.documents.backend;

          if (!analyzerOutput) {
            throw new Error("Analyzer output not found in context");
          }
          if (!prdOutput) {
            throw new Error("PRD output not found in context");
          }
          if (!userStoriesOutput) {
            throw new Error("User Stories output not found in context");
          }
          if (!architectureOutput) {
            throw new Error("Architecture output not found in context");
          }

          output = await frontendAgent.execute(
            aiProvider,
            {
              projectName: context.projectName,
              projectDescription: context.projectDescription,
              analyzerOutput,
              prdOutput,
              userStoriesOutput,
              architectureOutput,
              backendOutput,
            },
            agentContext
          );

          // Estimate tokens
          const estimate = frontendAgent.getTokenEstimate({
            projectName: context.projectName,
            projectDescription: context.projectDescription,
            analyzerOutput,
            prdOutput,
            userStoriesOutput,
            architectureOutput,
            backendOutput,
          });
          tokensUsed = estimate.input + estimate.output;
        } else if (agentType === "api") {
          // Use real API Agent
          const analyzerOutput = context.documents.analyzer;
          const databaseOutput = context.documents.database;
          const backendOutput = context.documents.backend;

          if (!analyzerOutput) {
            throw new Error("Analyzer output not found in context");
          }
          if (!databaseOutput) {
            throw new Error("Database output not found in context");
          }
          if (!backendOutput) {
            throw new Error("Backend output not found in context");
          }

          output = await apiAgent.execute(
            aiProvider,
            {
              projectName: context.projectName,
              projectDescription: context.projectDescription,
              analyzerOutput,
              databaseOutput,
              backendOutput,
            },
            agentContext
          );

          const estimate = apiAgent.getTokenEstimate({
            projectName: context.projectName,
            projectDescription: context.projectDescription,
            analyzerOutput,
            databaseOutput,
            backendOutput,
          });
          tokensUsed = estimate.input + estimate.output;
        } else if (agentType === "roadmap") {
          // Use real Roadmap Agent
          const analyzerOutput = context.documents.analyzer;
          const prdOutput = context.documents.prd;
          const userStoriesOutput = context.documents.user_stories;
          const architectureOutput = context.documents.architecture;
          const databaseOutput = context.documents.database;
          const backendOutput = context.documents.backend;
          const frontendOutput = context.documents.frontend;

          if (!analyzerOutput) {
            throw new Error("Analyzer output not found in context");
          }
          if (!prdOutput) {
            throw new Error("PRD output not found in context");
          }
          if (!userStoriesOutput) {
            throw new Error("User Stories output not found in context");
          }
          if (!architectureOutput) {
            throw new Error("Architecture output not found in context");
          }
          if (!databaseOutput) {
            throw new Error("Database output not found in context");
          }
          if (!backendOutput) {
            throw new Error("Backend output not found in context");
          }
          if (!frontendOutput) {
            throw new Error("Frontend output not found in context");
          }

          output = await roadmapAgent.execute(
            aiProvider,
            {
              projectName: context.projectName,
              projectDescription: context.projectDescription,
              analyzerOutput,
              prdOutput,
              userStoriesOutput,
              architectureOutput,
              databaseOutput,
              backendOutput,
              frontendOutput,
              securityOutput: context.documents.security,
              scalabilityOutput: context.documents.scalability,
              testingOutput: context.documents.testing,
              devopsOutput: context.documents.devops,
            },
            agentContext
          );

          const estimate = roadmapAgent.getTokenEstimate({
            projectName: context.projectName,
            projectDescription: context.projectDescription,
            analyzerOutput,
            prdOutput,
            userStoriesOutput,
            architectureOutput,
            databaseOutput,
            backendOutput,
            frontendOutput,
            securityOutput: context.documents.security,
            scalabilityOutput: context.documents.scalability,
            testingOutput: context.documents.testing,
            devopsOutput: context.documents.devops,
          });
          tokensUsed = estimate.input + estimate.output;
        } else if (agentType === "prompt_generator") {
          // Use real Prompt Generator Agent
          const analyzerOutput = context.documents.analyzer;
          const architectureOutput = context.documents.architecture;
          const databaseOutput = context.documents.database;
          const backendOutput = context.documents.backend;
          const frontendOutput = context.documents.frontend;
          const apiOutput = context.documents.api;

          if (!analyzerOutput) {
            throw new Error("Analyzer output not found in context");
          }
          if (!architectureOutput) {
            throw new Error("Architecture output not found in context");
          }
          if (!databaseOutput) {
            throw new Error("Database output not found in context");
          }
          if (!backendOutput) {
            throw new Error("Backend output not found in context");
          }
          if (!frontendOutput) {
            throw new Error("Frontend output not found in context");
          }
          if (!apiOutput) {
            throw new Error("API output not found in context");
          }

          output = await promptGeneratorAgent.execute(
            aiProvider,
            {
              projectName: context.projectName,
              projectDescription: context.projectDescription,
              analyzerOutput,
              architectureOutput,
              databaseOutput,
              backendOutput,
              frontendOutput,
              apiOutput,
              prdOutput: context.documents.prd,
              securityOutput: context.documents.security,
              scalabilityOutput: context.documents.scalability,
              testingOutput: context.documents.testing,
              devopsOutput: context.documents.devops,
            },
            agentContext
          );

          const estimate = promptGeneratorAgent.getTokenEstimate({
            projectName: context.projectName,
            projectDescription: context.projectDescription,
            analyzerOutput,
            architectureOutput,
            databaseOutput,
            backendOutput,
            frontendOutput,
            apiOutput,
            prdOutput: context.documents.prd,
            securityOutput: context.documents.security,
            scalabilityOutput: context.documents.scalability,
            testingOutput: context.documents.testing,
            devopsOutput: context.documents.devops,
          });
          tokensUsed = estimate.input + estimate.output;
        } else if (agentType === "validation") {
          // Use real Validation Agent
          const analyzerOutput = context.documents.analyzer;
          const businessAnalysisOutput = context.documents.business_analysis;
          const prdOutput = context.documents.prd;
          const userStoriesOutput = context.documents.user_stories;
          const architectureOutput = context.documents.architecture;
          const databaseOutput = context.documents.database;
          const backendOutput = context.documents.backend;
          const frontendOutput = context.documents.frontend;
          const apiOutput = context.documents.api;
          const securityOutput = context.documents.security;
          const roadmapOutput = context.documents.roadmap;

          if (!analyzerOutput) {
            throw new Error("Analyzer output not found in context");
          }
          if (!businessAnalysisOutput) {
            throw new Error("Business Analysis output not found in context");
          }
          if (!prdOutput) {
            throw new Error("PRD output not found in context");
          }
          if (!userStoriesOutput) {
            throw new Error("User Stories output not found in context");
          }
          if (!architectureOutput) {
            throw new Error("Architecture output not found in context");
          }
          if (!databaseOutput) {
            throw new Error("Database output not found in context");
          }
          if (!backendOutput) {
            throw new Error("Backend output not found in context");
          }
          if (!frontendOutput) {
            throw new Error("Frontend output not found in context");
          }
          if (!apiOutput) {
            throw new Error("API output not found in context");
          }
          if (!securityOutput) {
            throw new Error("Security output not found in context");
          }
          if (!roadmapOutput) {
            throw new Error("Roadmap output not found in context");
          }

          output = await validationAgent.execute(
            aiProvider,
            {
              projectName: context.projectName,
              projectDescription: context.projectDescription,
              analyzerOutput,
              businessAnalysisOutput,
              prdOutput,
              userStoriesOutput,
              architectureOutput,
              databaseOutput,
              backendOutput,
              frontendOutput,
              apiOutput,
              securityOutput,
              roadmapOutput,
              scalabilityOutput: context.documents.scalability,
              testingOutput: context.documents.testing,
              devopsOutput: context.documents.devops,
            },
            agentContext
          );

          const estimate = validationAgent.getTokenEstimate({
            projectName: context.projectName,
            projectDescription: context.projectDescription,
            analyzerOutput,
            businessAnalysisOutput,
            prdOutput,
            userStoriesOutput,
            architectureOutput,
            databaseOutput,
            backendOutput,
            frontendOutput,
            apiOutput,
            securityOutput,
            roadmapOutput,
            scalabilityOutput: context.documents.scalability,
            testingOutput: context.documents.testing,
            devopsOutput: context.documents.devops,
          });
          tokensUsed = estimate.input + estimate.output;
        } else {
          // For other agents, use generic prompt-based approach (temporary)
          const prompt = this.generatePrompt(agentType, context);

          // Update status to generating
          await agentExecutionTracker.updateExecution(execution.id, {
            status: "generating",
          });

          const response = await aiProvider.generate([
            {
              role: "user",
              content: prompt,
            },
          ], {
            model: agentModel,
            temperature: 0.7,
            maxTokens: 4000,
          });

          output = this.parseAgentOutput(agentType, response.content);
          tokensUsed = response.usage?.totalTokens || 0;
        }

        // Update status to validating
        await agentExecutionTracker.updateExecution(execution.id, {
          status: "validating",
        });

        // Validate output
        const validationErrors = this.validateAgentOutput(agentType, output);

        if (validationErrors.length > 0) {
          // Validation failed
          await agentExecutionTracker.updateExecution(execution.id, {
            status: "failed",
            validationErrors,
            completedAt: new Date(),
          });

          retryCount++;
          if (retryCount < MAX_RETRY_COUNT) {
            await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
            continue;
          }

          return {
            success: false,
            errors: validationErrors,
          };
        }

        // The caller commits this validated result atomically with the document.
        return {
          success: true,
          data: output,
          tokensUsed,
          executionId: execution.id,
        };
      } catch (error) {
        retryCount++;
        const rawMessage = error instanceof Error ? error.message : "Unknown error";
        if (rawMessage === "Generation is no longer running.") {
          return { success: false, errors: [rawMessage] };
        }
        // Log a bounded, redacted diagnostic, not prompts or credentials.
        retryAfterLength = /truncat|finish reason: length/i.test(rawMessage);
        const category = /Required prompt rules unavailable/i.test(rawMessage) ? "missing-rules" : /HTTP (401|403|404)\b|Invalid Key/i.test(rawMessage) ? "credential-or-model" : /no credits|credits remaining|insufficient[_ ]quota|billing/i.test(rawMessage) ? "credits" : /truncat|length/i.test(rawMessage) ? "truncated" : /empty model response/i.test(rawMessage) ? "empty" : /validation|parse|missing or empty section|document must contain/i.test(rawMessage) ? "format" : /timeout|timed out/i.test(rawMessage) ? "timeout" : /429|rate limit/i.test(rawMessage) ? "rate-limit" : "other";
        console.warn(`[generation] job=${jobId} agent=${agentType} category=${category}`);
        const message = toUserFacingAIError(error);
        // Bad credentials, denied model access, and unsupported providers will
        // not improve with another identical call. Fail promptly with the
        // provider's actionable message instead of leaving a 0% card running.
        const permanentFailure = /HTTP (401|403|404)\b|Invalid Key|Unsupported AI provider|No AI API key|no credits|credits remaining|insufficient[_ ]quota|billing|Required prompt rules unavailable/i.test(rawMessage);
        if (executionId) {
            try {
              await agentExecutionTracker.updateExecution(executionId, {
                status: "failed",
                errorMessage: message,
                completedAt: new Date(),
              });
            } catch {
              // ignore tracker update failures
            }
          }
        if (permanentFailure || retryCount >= MAX_RETRY_COUNT) {
          console.warn(`[generation] job=${jobId} agent=${agentType} attempt=${retryCount} outcome=failed`);
          return {
            success: false,
            errors: [message],
          };
        }
        void this.emitProgress(jobId, "agent_retry", `Retrying ${agentScheduler.getAgentDisplayName(agentType)} (${retryCount + 1}/${MAX_RETRY_COUNT})`);
        console.warn(`[generation] job=${jobId} agent=${agentType} attempt=${retryCount} outcome=retry`);
        await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS * retryCount));
      }
    }

    return {
      success: false,
      errors: ["Max retries exceeded"],
    };
  }

  /**
   * Generate prompt for specific agent
   */
  private generatePrompt(agentType: AgentType, context: ProjectContext): string {
    // This is a simplified version - in production, use more sophisticated prompts
    const basePrompt = `You are an expert software architect working on the "${context.projectName}" project.

Project Description: ${context.projectDescription}

Tech Preferences: ${JSON.stringify(context.techPreferences, null, 2)}

Scale Target: ${context.scaleTarget}
`;

    const agentPrompts: Partial<Record<AgentType, string>> = {
      analyzer: `${basePrompt}

Analyze this project and provide:
1. Project complexity (simple/medium/complex/enterprise)
2. Target users
3. Core features
4. Recommended technology stack
5. Key technical challenges

Respond in JSON format.`,

      business_analysis: `${basePrompt}

Previous Analysis: ${JSON.stringify(context.documents.analyzer || {}, null, 2)}

Create a comprehensive business analysis including:
1. Vision statement
2. Mission statement  
3. Business goals
4. Problem statement
5. Market overview
6. Value proposition

Respond in JSON format.`,

      prd: `${basePrompt}

Previous Documents:
${JSON.stringify({ analyzer: context.documents.analyzer, business_analysis: context.documents.business_analysis }, null, 2)}

Create a Product Requirements Document (PRD) with:
1. Functional requirements
2. Non-functional requirements
3. Goals and success metrics
4. Out-of-scope items
5. Constraints

Respond in JSON format.`,

      user_stories: `${basePrompt}

Create user stories based on the PRD.

Respond in JSON format with user stories, personas, and acceptance criteria.`,

      architecture: `${basePrompt}

Design the system architecture.

Respond in JSON format with architecture decisions, technology stack, and infrastructure.`,

      database: `${basePrompt}

Design the database schema.

Respond in JSON format with tables, relationships, and indexes.`,

      backend: `${basePrompt}

Design the backend architecture.

Respond in JSON format with services, APIs, and business logic.`,

      frontend: `${basePrompt}

Design the frontend architecture.

Respond in JSON format with components, pages, and state management.`,

      api: `${basePrompt}

Design the API specification.

Respond in JSON format with endpoints, request/response models, and error handling.`,

      security: `${basePrompt}

Design the security architecture.

Respond in JSON format with authentication, authorization, and security measures.`,

      roadmap: `${basePrompt}

Create an implementation roadmap.

Respond in JSON format with phases, milestones, and timeline.`,

      prompt_generator: `${basePrompt}

Generate AI coding assistant prompts.

Respond in JSON format with prompts for Cursor, Claude, and GitHub Copilot.`,

      validation: `${basePrompt}

Validate all generated documents for consistency.

Respond in JSON format with validation results.`,
    };

    return agentPrompts[agentType] || basePrompt;
  }

  /**
   * Parse agent output
   */
  private parseAgentOutput(_agentType: AgentType, text: string): any {
    try {
      // Try to extract JSON from response
      const jsonMatch = text.match(/```json\n([\s\S]*?)\n```/) || text.match(/\{[\s\S]*\}/);
      if (jsonMatch) {
        const jsonText = jsonMatch[1] || jsonMatch[0];
        return JSON.parse(jsonText);
      }
      return { content: text };
    } catch {
      return { content: text };
    }
  }

  /**
   * Validate agent output
   */
  private validateAgentOutput(_agentType: AgentType, output: any): string[] {
    const errors: string[] = [];

    if (typeof output === "string") {
      return output.trim() ? [] : ["Document is empty"];
    }

    if (!output || typeof output !== "object") {
      errors.push("Output must be a valid object");
      return errors;
    }

    // Add agent-specific validation here
    // For now, just check that output exists
    if (Object.keys(output).length === 0) {
      errors.push("Output is empty");
    }

    return errors;
  }

  /**
   * Subscribe to progress updates
   */
  subscribeToProgress(jobId: string, callback: ProgressCallback): () => void {
    const callbacks = this.progressCallbacks.get(jobId) || [];
    callbacks.push(callback);
    this.progressCallbacks.set(jobId, callbacks);

    // Return unsubscribe function
    return () => {
      const cbs = this.progressCallbacks.get(jobId) || [];
      const index = cbs.indexOf(callback);
      if (index > -1) {
        cbs.splice(index, 1);
      }
      if (cbs.length === 0) {
        this.progressCallbacks.delete(jobId);
      }
    };
  }

  /**
   * Emit progress update
   */
  private async emitProgress(jobId: string, _type: string, message?: string): Promise<void> {
    const job = await queueManager.getJob(jobId);
    if (!job) return;

    const enabledAgents = (job.context as ProjectContext)?.enabledAgents;
    const { completed, progress } = summarizeJobProgress((job.completedAgents as AgentType[]) || [], enabledAgents);
    const update: ProgressUpdate = {
      jobId: job.id,
      projectId: job.projectId,
      status: job.status as any,
      currentAgent: job.currentAgent as AgentType | undefined,
      completedAgents: completed,
      failedAgents: (job.failedAgents as AgentType[]) || [],
      enabledAgents,
      progress,
      startedAt: job.startedAt?.toISOString(),
      updatedAt: job.updatedAt?.toISOString(),
      totalTokens: job.totalTokens || 0,
      message,
      timestamp: new Date().toISOString(),
    };

    if (job.status === "failed") {
      update.error = job.errorMessage || undefined;
    }

    const callbacks = this.progressCallbacks.get(jobId) || [];
    callbacks.forEach((callback) => {
      try {
        callback(update);
      } catch (error) {
        console.error("Error in progress callback:", error);
      }
    });
  }

  /**
   * Get job status
   */
  async getJobStatus(jobId: string): Promise<ProgressUpdate | null> {
    const job = await queueManager.getJob(jobId);
    if (!job) return null;

    const enabledAgents = (job.context as ProjectContext)?.enabledAgents;
    const { completed, progress } = summarizeJobProgress((job.completedAgents as AgentType[]) || [], enabledAgents);
    return {
      jobId: job.id,
      projectId: job.projectId,
      status: job.status as any,
      currentAgent: job.currentAgent as AgentType | undefined,
      completedAgents: completed,
      failedAgents: (job.failedAgents as AgentType[]) || [],
      enabledAgents,
      progress,
      startedAt: job.startedAt?.toISOString(),
      updatedAt: job.updatedAt?.toISOString(),
      totalTokens: job.totalTokens || 0,
      error: job.errorMessage || undefined,
      timestamp: new Date().toISOString(),
    };
  }

  /**
   * Cancel a job
   */
  async cancelJob(jobId: string): Promise<void> {
    const job = await queueManager.getJob(jobId);
    if (!job) {
      throw new Error("Job not found");
    }

    if (await queueManager.cancelJob(jobId, job.projectId)) {
      this.jobApiKeys.delete(jobId);
      this.emitProgress(jobId, "cancelled", "Job cancelled by user");
    }
  }

  /**
   * Calculate cost of tokens based on AI provider and model
   */
  private calculateTokenCost(
    provider: string,
    model: string = "default",
    tokens: number
  ): number {
    // Cost per 1k tokens in cents
    const costPer1kTokens: Record<string, Record<string, number>> = {
      openai: {
        "gpt-4": 6, // Average of input (3¢) and output (6¢)
        "gpt-4-turbo": 3, // Average of input (1¢) and output (3¢)
        "gpt-3.5-turbo": 0.15, // Average of input (0.1¢) and output (0.2¢)
        "default": 3,
      },
      anthropic: {
        "claude-3-opus": 4.5, // Average of input (1.5¢) and output (7.5¢)
        "claude-3-sonnet": 0.9, // Average of input (0.3¢) and output (1.5¢)
        "claude-3-haiku": 0.15, // Average of input (0.025¢) and output (0.125¢)
        "default": 0.9,
      },
      openrouter: {
        "default": 1, // Average cost for various models
      },
    };

    const providerCosts = costPer1kTokens[provider.toLowerCase()];
    if (!providerCosts) {
      // Fallback cost for unknown providers
      return Math.round((tokens / 1000) * 2); // 2 cents per 1k tokens
    }

    const modelCost = providerCosts[model] || providerCosts.default || 2;
    return Math.round((tokens / 1000) * modelCost);
  }
}

export const orchestrator = new PipelineOrchestrator();
