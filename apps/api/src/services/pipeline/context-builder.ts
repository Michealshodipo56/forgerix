import { resolveSoleModel } from "../ai/sole-model";
import {
  enrichDescriptionWithMemory,
  normalizeProjectMemory,
  type ProjectMemory,
} from "../memory/project-memory";

import type { ProjectContext, AgentType } from "./types";

export interface BuildContextInput {
  projectId: string;
  userId: string;
  projectName: string;
  projectDescription: string;
  techPreferences?: Record<string, unknown>;
  memory?: ProjectMemory | null;
  scaleTarget?: string;
  aiProvider: string;
  aiModel?: string;
  generationOptions?: Record<string, unknown>;
  /** Agent IDs that are enabled — undefined means all */
  enabledAgents?: AgentType[];
  /** Per-agent model override map */
  agentModels?: Partial<Record<AgentType, string>>;
  /** When true, the orchestrator writes the analyzer's short description back to the project */
  backfillDescription?: boolean;
}

/**
 * Context Builder
 * Creates the initial shared project context used by all agents
 */
export class ContextBuilder {
  /**
   * Build initial project context
   */
  buildInitialContext(input: BuildContextInput): ProjectContext {
    const memory = normalizeProjectMemory(input.memory);
    const hasMemory =
      memory.facts.length > 0 ||
      memory.constraints.length > 0 ||
      memory.stack.length > 0 ||
      Object.keys(memory.preferences).length > 0;

    return {
      projectId: input.projectId,
      userId: input.userId,
      projectName: input.projectName,
      // Enrich description so every agent inherits Ted-style memory without per-agent edits
      projectDescription: enrichDescriptionWithMemory(
        input.projectDescription,
        hasMemory ? memory : null,
      ),
      techPreferences: input.techPreferences || {},
      memory: hasMemory ? memory : undefined,
      scaleTarget: input.scaleTarget || "medium",
      aiProvider: "evomap",
      aiModel: resolveSoleModel(input.aiModel),
      generationOptions: input.generationOptions || {},
      enabledAgents: input.enabledAgents,
      agentModels: input.agentModels
        ? (Object.fromEntries(
            Object.entries(input.agentModels).map(([agent, model]) => [
              agent,
              resolveSoleModel(model),
            ]),
          ) as Partial<Record<AgentType, string>>)
        : undefined,
      documents: {} as Record<AgentType, any>,
      metadata: {
        createdAt: new Date().toISOString(),
        version: 1,
        hasProjectMemory: hasMemory,
        backfillDescription: input.backfillDescription ?? false,
      },
    };
  }

  /**
   * Update context with agent output
   */
  updateContext(
    context: ProjectContext,
    agentType: AgentType,
    output: any
  ): ProjectContext {
    return {
      ...context,
      documents: {
        ...context.documents,
        [agentType]: output,
      },
      metadata: {
        ...context.metadata,
        [`${agentType}CompletedAt`]: new Date().toISOString(),
      },
    };
  }

  /**
   * Validate context structure
   */
  validateContext(context: ProjectContext): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!context.projectId) {
      errors.push("Missing projectId");
    }
    if (!context.userId) {
      errors.push("Missing userId");
    }
    if (!context.projectName || context.projectName.trim() === "") {
      errors.push("Missing or empty projectName");
    }
    if (!context.projectDescription || context.projectDescription.trim() === "") {
      errors.push("Missing or empty projectDescription");
    }
    if (!context.aiProvider) {
      errors.push("Missing aiProvider");
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }

  /**
   * Get relevant context for specific agent
   * This can be used to reduce context size sent to AI providers
   */
  getAgentContext(context: ProjectContext, _agentType: AgentType): Partial<ProjectContext> {
    // For now, return full context
    // Future: implement smart context filtering based on agent needs
    return context;
  }
}

export const contextBuilder = new ContextBuilder();
