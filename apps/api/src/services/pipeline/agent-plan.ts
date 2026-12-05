import { AGENT_EXECUTION_ORDER, type AgentType } from "./types";

export function planAgents(
  requestedAgents: AgentType[],
  priorDocuments: Partial<Record<AgentType, unknown>>,
): {
  enabledAgents: AgentType[];
  seedDocuments: Partial<Record<AgentType, unknown>>;
} {
  const requested = new Set(requestedAgents);
  const seedDocuments: Partial<Record<AgentType, unknown>> = {};
  for (const agent of AGENT_EXECUTION_ORDER) {
    if (!requested.has(agent) && priorDocuments[agent]) seedDocuments[agent] = priorDocuments[agent];
  }
  if (!requested.has("analyzer") && priorDocuments.analyzer) {
    seedDocuments.analyzer = priorDocuments.analyzer;
  } else if (!requested.has("analyzer")) {
    // First generation always includes Project Analysis; no other disabled
    // document may be pulled into the run as a prerequisite.
    requested.add("analyzer");
  }
  return {
    enabledAgents: AGENT_EXECUTION_ORDER.filter((agent) => requested.has(agent)),
    seedDocuments,
  };
}
