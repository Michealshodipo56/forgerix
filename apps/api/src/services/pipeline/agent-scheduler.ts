import type { AgentType } from "./types";
import { AGENT_EXECUTION_ORDER, AGENT_DEPENDENCIES } from "./types";

/**
 * Agent Scheduler
 * Determines execution order and manages agent dependencies
 */
export class AgentScheduler {
  /**
   * Get the next agent to execute
   */
  getNextAgent(
    completedAgents: AgentType[],
    failedAgents: AgentType[]
  ): AgentType | null {
    for (const agent of AGENT_EXECUTION_ORDER) {
      // Skip if already completed
      if (completedAgents.includes(agent)) {
        continue;
      }

      // Skip if already failed
      if (failedAgents.includes(agent)) {
        continue;
      }

      // Check if dependencies are satisfied
      if (this.areDependenciesMet(agent, completedAgents)) {
        return agent;
      }
    }

    return null;
  }

  /**
   * Check if agent dependencies are satisfied
   */
  areDependenciesMet(agent: AgentType, completedAgents: AgentType[]): boolean {
    const dependencies = AGENT_DEPENDENCIES[agent] || [];

    return dependencies.every((dep) => completedAgents.includes(dep));
  }

  /**
   * Get all agents that can run in parallel
   * (for future parallel execution support)
   */
  getParallelAgents(
    completedAgents: AgentType[],
    failedAgents: AgentType[]
  ): AgentType[] {
    const readyAgents: AgentType[] = [];

    for (const agent of AGENT_EXECUTION_ORDER) {
      if (completedAgents.includes(agent) || failedAgents.includes(agent)) {
        continue;
      }

      if (this.areDependenciesMet(agent, completedAgents)) {
        readyAgents.push(agent);
      }
    }

    return readyAgents;
  }

  /**
   * Get remaining agents
   */
  getRemainingAgents(
    completedAgents: AgentType[],
    failedAgents: AgentType[]
  ): AgentType[] {
    return AGENT_EXECUTION_ORDER.filter(
      (agent) =>
        !completedAgents.includes(agent) && !failedAgents.includes(agent)
    );
  }

  /**
   * Get progress percentage
   */
  getProgress(completedAgents: AgentType[]): number {
    return Math.round(
      (completedAgents.length / AGENT_EXECUTION_ORDER.length) * 100
    );
  }

  /**
   * Check if pipeline is complete
   */
  isComplete(completedAgents: AgentType[]): boolean {
    return completedAgents.length === AGENT_EXECUTION_ORDER.length;
  }

  /**
   * Get agent display name
   */
  getAgentDisplayName(agentType: AgentType): string {
    const names: Record<AgentType, string> = {
      analyzer: "Project Analysis",
      business_analysis: "Business Analysis",
      prd: "Product Requirements",
      user_stories: "User Stories",
      architecture: "System Architecture",
      database: "Database Design",
      backend: "Backend Architecture",
      frontend: "Frontend Architecture",
      api: "API Specification",
      security: "Security Review",
      scalability: "Scalability Analysis",
      testing: "Testing Strategy",
      devops: "DevOps Pipeline",
      roadmap: "Implementation Roadmap",
      prompt_generator: "AI Prompts",
      validation: "Final Validation",
    };

    return names[agentType] || agentType;
  }

  /**
   * Get all agents in execution order
   */
  getAllAgents(): AgentType[] {
    return [...AGENT_EXECUTION_ORDER];
  }

  /**
   * Get agent dependencies
   */
  getAgentDependencies(agentType: AgentType): AgentType[] {
    return AGENT_DEPENDENCIES[agentType] || [];
  }

  /**
   * Get every ancestor dependency of an agent (recursive, deduped).
   * Used to figure out what a scoped/single-document regeneration needs.
   */
  getTransitiveDependencies(agentType: AgentType): AgentType[] {
    const seen = new Set<AgentType>();
    const queue: AgentType[] = [...(AGENT_DEPENDENCIES[agentType] || [])];

    while (queue.length > 0) {
      const dep = queue.shift();
      if (!dep || seen.has(dep)) continue;
      seen.add(dep);
      queue.push(...(AGENT_DEPENDENCIES[dep] || []));
    }

    return Array.from(seen);
  }
}

export const agentScheduler = new AgentScheduler();
