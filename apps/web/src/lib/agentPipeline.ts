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
