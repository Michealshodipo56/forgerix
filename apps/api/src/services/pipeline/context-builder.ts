import type { ProjectContext, AgentType } from "./types";

export interface BuildContextInput {
  projectId: string;
  userId: string;
  projectName: string;
  projectDescription: string;
  techPreferences?: Record<string, any>;
  scaleTarget?: string;
  aiProvider: string;
  aiModel?: string;
  generationOptions?: Record<string, any>;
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
    return {
      projectId: input.projectId,
      userId: input.userId,
      projectName: input.projectName,
      projectDescription: input.projectDescription,
      techPreferences: input.techPreferences || {},
      scaleTarget: input.scaleTarget || "medium",
      aiProvider: input.aiProvider,
      aiModel: input.aiModel,
      generationOptions: input.generationOptions || {},
      documents: {} as Record<AgentType, any>,
      metadata: {
        createdAt: new Date().toISOString(),
        version: 1,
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
