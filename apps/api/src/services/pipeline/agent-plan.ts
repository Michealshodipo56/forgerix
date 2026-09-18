import { agentScheduler } from "./agent-scheduler";
import type { AgentType } from "./types";

export function planAgents(
  requestedAgents: AgentType[],
  priorDocuments: Partial<Record<AgentType, unknown>>,
): {
  enabledAgents: AgentType[];
  seedDocuments: Partial<Record<AgentType, unknown>>;
  focusedDocument?: AgentType;
} {
  const focusedDocument = requestedAgents.length === 1 ? requestedAgents[0] : undefined;
  const requested = new Set(requestedAgents);
  const closure = new Set<AgentType>();
  const seedDocuments: Partial<Record<AgentType, unknown>> = {};

  if (focusedDocument) {
    closure.add(focusedDocument);
    if (!priorDocuments.analyzer && focusedDocument !== "analyzer") closure.add("analyzer");
    else if (priorDocuments.analyzer) seedDocuments.analyzer = priorDocuments.analyzer;
  } else {
    for (const agent of requested) {
      closure.add(agent);
      for (const dep of agentScheduler.getTransitiveDependencies(agent)) closure.add(dep);
    }
  }

  const enabledAgents: AgentType[] = [];
  for (const agent of closure) {
    if (focusedDocument || requested.has(agent) || !priorDocuments[agent]) enabledAgents.push(agent);
    else seedDocuments[agent] = priorDocuments[agent];
  }
  return { enabledAgents, seedDocuments, focusedDocument };
}
