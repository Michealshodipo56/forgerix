import { AGENT_EXECUTION_ORDER, type AgentType } from "./types";

/** Disabled dependencies may be stored in completedAgents, but aren't documents. */
export function summarizeJobProgress(
  completedAgents: readonly AgentType[],
  enabledAgents?: readonly AgentType[],
) {
  const eligible = new Set(enabledAgents?.length ? enabledAgents : AGENT_EXECUTION_ORDER);
  const completed = [...new Set(completedAgents)].filter((agent) => eligible.has(agent));
  return {
    completed,
    progress: Math.round((100 * completed.length) / eligible.size),
  };
}
