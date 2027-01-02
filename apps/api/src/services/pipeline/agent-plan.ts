import { AGENT_EXECUTION_ORDER, isAgentType, type AgentType } from "./types";

export class InvalidGenerationSelectionError extends Error {
  constructor() { super("Choose one or more valid agents and valid model overrides."); }
}

export function validateGenerationSelection(requested?: AgentType[], overrides?: Partial<Record<AgentType, string>>, primaryModel?: string): void {
  if (requested !== undefined && (!requested.length || requested.some(agent => !isAgentType(agent)))) {
    throw new InvalidGenerationSelectionError();
  }
  if (primaryModel !== undefined && (typeof primaryModel !== "string" || !primaryModel.trim())) {
    throw new InvalidGenerationSelectionError();
  }
  if (overrides && Object.entries(overrides).some(([agent, model]) => !isAgentType(agent) || typeof model !== "string" || !model.trim())) {
    throw new InvalidGenerationSelectionError();
  }
}

export function planAgents(
  requestedAgents: AgentType[],
  priorDocuments: Partial<Record<AgentType, unknown>>,
): {
  enabledAgents: AgentType[];
  seedDocuments: Partial<Record<AgentType, unknown>>;
} {
  validateGenerationSelection(requestedAgents);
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
