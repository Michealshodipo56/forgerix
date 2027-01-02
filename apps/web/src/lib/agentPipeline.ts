import { readAccountValue } from "./accountStorage.ts";
export type BackendAgentType =
  | "analyzer"
  | "business_analysis"
  | "prd"
  | "user_stories"
  | "architecture"
  | "database"
  | "backend"
  | "frontend"
  | "api"
  | "security"
  | "scalability"
  | "testing"
  | "devops"
  | "roadmap"
  | "prompt_generator"
  | "validation";

const AGENT_EXECUTION_ORDER: BackendAgentType[] = [
  "analyzer",
  "business_analysis",
  "prd",
  "user_stories",
  "architecture",
  "database",
  "backend",
  "frontend",
  "api",
  "security",
  "scalability",
  "testing",
  "devops",
  "roadmap",
  "prompt_generator",
  "validation",
];

/** Maps UI agent ids (Agents page) to backend pipeline agent types. */
export const FRONTEND_TO_BACKEND_AGENT: Record<string, BackendAgentType> = {
  "biz-analysis": "business_analysis",
  prd: "prd",
  "sys-arch": "architecture",
  "db-design": "database",
  "frontend-bp": "frontend",
  "backend-bp": "backend",
  "api-spec": "api",
  security: "security",
  devops: "devops",
  scalability: "scalability",
  testing: "testing",
};

interface StoredAgentConfig {
  id: string;
  active?: boolean;
  model?: string;
  provider?: string;
}

export interface AgentGenerationOptions {
  aiProvider: string;
  aiModel?: string;
  enabledAgents: BackendAgentType[];
  agentModels: Partial<Record<BackendAgentType, string>>;
  /** Resolved on the API from the key saved on the signed-in account. */
  apiKey?: string;
  configurationError?: string;
}

export function resolveBackendAgents(frontendAgentIds: string[]): BackendAgentType[] {
  const wanted = new Set<BackendAgentType>();

  for (const id of frontendAgentIds) {
    const backend = FRONTEND_TO_BACKEND_AGENT[id];
    if (backend) wanted.add(backend);
  }

  // Toggle state is the selection. Never add another document merely because
  // an enabled agent has a dependency on it.
  return AGENT_EXECUTION_ORDER.filter((agent) => wanted.has(agent));
}

export type BlueprintScope = "configured" | "quick";

export function resolveBlueprintScope(
  scope: BlueprintScope,
  configuredAgents: BackendAgentType[],
): BackendAgentType[] {
  if (scope === "quick") return ["analyzer", "business_analysis", "prd"];
  return configuredAgents.length && !configuredAgents.includes("analyzer")
    ? ["analyzer", ...configuredAgents]
    : configuredAgents;
}

export function readAgentGenerationOptions(accountId?: string): AgentGenerationOptions {
  let configs: StoredAgentConfig[] = [];

  try {
    const raw =
      typeof window !== "undefined"
        ? readAccountValue("local", "promptforge_agent_configs", accountId)
        : null;
    if (raw) {
      configs = JSON.parse(raw) as StoredAgentConfig[];
    }
  } catch {
    configs = [];
  }

  const activeConfigs = configs.filter((c) => c.active !== false);
  const noAgentsSelected = configs.length > 0 && activeConfigs.length === 0;
  const activeIds =
    activeConfigs.length > 0
      ? activeConfigs.map((c) => c.id)
      : noAgentsSelected
        ? []
        : ["biz-analysis", "prd", "sys-arch", "frontend-bp", "backend-bp", "api-spec", "scalability", "devops"];

  const enabledAgents = resolveBackendAgents(activeIds);

  const agentModels: Partial<Record<BackendAgentType, string>> = {};
  for (const config of activeConfigs) {
    const backend = FRONTEND_TO_BACKEND_AGENT[config.id];
    if (backend && config.model) {
      agentModels[backend] = config.model;
    }
  }

  const primary = activeConfigs[0];
  const aiProvider = primary?.provider || "evomap";
  const aiModel = primary?.model;
  const configurationError = noAgentsSelected
    ? "Select at least one document on Agents / API before generating."
    : undefined;

  return {
    aiProvider,
    aiModel,
    enabledAgents,
    agentModels,
    configurationError,
  };
}

/** Resolve the saved assignments against the current provider catalog. */
export function resolveGenerationModels(catalog: import("./api/models").AvailableModel[], options = readAgentGenerationOptions()) {
  const available = new Set(catalog.map(model => model.id));
  const assigned = Object.fromEntries(Object.entries(options.agentModels).filter((entry): entry is [string, string] => typeof entry[1] === "string" && available.has(entry[1])));
  const platform = catalog.filter(model => model.source === "server");
  const candidates = platform.length ? platform : catalog;
  const fallback = candidates.find(model => /gpt[-\s]?6[-\s]?luna/i.test(model.modelId || model.id)) ?? candidates.find(model => /deepseek.*flash/i.test(model.modelId || model.id)) ?? candidates[0];
  const preferred = catalog.find(model => model.id === options.aiModel) ?? fallback;
  return { ...options, aiProvider: preferred?.provider || options.aiProvider, aiModel: preferred?.id, agentModels: assigned };
}
