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
  "roadmap",
  "prompt_generator",
  "validation",
];

const AGENT_DEPENDENCIES: Record<BackendAgentType, BackendAgentType[]> = {
  analyzer: [],
  business_analysis: ["analyzer"],
  prd: ["business_analysis"],
  user_stories: ["prd"],
  architecture: ["user_stories"],
  database: ["architecture"],
  backend: ["architecture", "database"],
  frontend: ["architecture", "backend"],
  api: ["backend", "frontend"],
  security: ["api"],
  roadmap: ["security"],
  prompt_generator: ["roadmap"],
  validation: ["prompt_generator"],
};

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
  devops: "roadmap",
  scalability: "validation",
  testing: "user_stories",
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
  /** User BYOK from Agents page (general / provider key). */
  apiKey?: string;
  configurationError?: string;
}

function addAgentWithDependencies(
  agent: BackendAgentType,
  expanded: Set<BackendAgentType>,
) {
  if (expanded.has(agent)) return;
  for (const dep of AGENT_DEPENDENCIES[agent]) {
    addAgentWithDependencies(dep, expanded);
  }
  expanded.add(agent);
}

export function resolveBackendAgents(frontendAgentIds: string[]): BackendAgentType[] {
  const wanted = new Set<BackendAgentType>();

  for (const id of frontendAgentIds) {
    const backend = FRONTEND_TO_BACKEND_AGENT[id];
    if (backend) wanted.add(backend);
  }

  if (wanted.size === 0) {
    wanted.add("analyzer");
    wanted.add("business_analysis");
  }

  const expanded = new Set<BackendAgentType>();
  for (const agent of wanted) {
    addAgentWithDependencies(agent, expanded);
  }

  return AGENT_EXECUTION_ORDER.filter((agent) => expanded.has(agent));
}

export function readAgentGenerationOptions(): AgentGenerationOptions {
  let configs: StoredAgentConfig[] = [];

  try {
    const raw =
      typeof window !== "undefined"
        ? localStorage.getItem("promptforge_agent_configs")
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
      : noAgentsSelected ? [] : ["biz-analysis", "prd", "sys-arch"];

  const enabledAgents = noAgentsSelected ? [] : activeIds.length === 1 && FRONTEND_TO_BACKEND_AGENT[activeIds[0]]
    ? [FRONTEND_TO_BACKEND_AGENT[activeIds[0]]]
    : resolveBackendAgents(activeIds);

  const agentModels: Partial<Record<BackendAgentType, string>> = {};
  for (const config of activeConfigs) {
    const backend = FRONTEND_TO_BACKEND_AGENT[config.id];
    if (backend && config.model) {
      agentModels[backend] = config.model;
    }
  }

  const primary = activeConfigs[0];
  let aiProvider = primary?.provider || "evomap";
  const aiModel = primary?.model;

  let apiKey: string | undefined;
  let configurationError: string | undefined = noAgentsSelected
    ? "Select at least one document on Agents / API before generating."
    : undefined;
  try {
    const rawKeys =
      typeof window !== "undefined"
        ? localStorage.getItem("promptforge_api_keys")
        : null;
    if (rawKeys) {
      const keys = JSON.parse(rawKeys) as {
        provider?: string;
        key?: string;
        status?: string;
        providerHint?: string;
        detectedProvider?: string;
      }[];
      const general = keys.find(
        (k) => k.provider === "general" && k.key && k.key.length > 0 && k.status !== "invalid",
      );
      const anyConnected = keys.find(
        (k) => k.key && k.key.length > 0 && k.status !== "invalid",
      );
      const selectedKey = general || anyConnected;
      apiKey = selectedKey?.key || undefined;
      if (selectedKey) {
        const selectedProvider = selectedKey.provider === "general"
          ? selectedKey.providerHint || selectedKey.detectedProvider
          : selectedKey.provider;
        if (!selectedProvider || selectedProvider === "unknown") {
          configurationError = "Choose the provider for your General Key on Agents / API, then save it again.";
        } else {
          aiProvider = selectedProvider;
        }
      }
    }
  } catch {
    apiKey = undefined;
  }

  return {
    aiProvider,
    aiModel,
    enabledAgents,
    agentModels,
    apiKey,
    configurationError,
  };
}
