export type ModelProvider = "openai" | "anthropic" | "google" | "evomap";

/** Free-tier EvoMap models — only these until the user adds a BYOK key. */
export const FREE_EVOMAP_MODELS = [
  "DeepSeek V4 Flash",
  "GLM 5.1",
  "Kimi K2.6",
] as const;

export const DEFAULT_FREE_MODEL = FREE_EVOMAP_MODELS[0];

/** Models unlocked when the matching provider API key is connected. */
export const PROVIDER_MODELS: Record<Exclude<ModelProvider, "evomap">, string[]> = {
  openai: ["Gpt 5.4", "Gpt 5.6 Luna", "Gpt 5.6 Sol", "Gpt 5.6 Terra", "gpt-4o", "gpt-4o-mini"],
  anthropic: ["Claude Opus 4.8", "Claude Opus 4.7", "claude-3-5-sonnet", "claude-3-haiku"],
  google: ["Gemini 3.1 Pro", "gemini-1.5-pro", "gemini-1.5-flash"],
};

export function providerForModel(model: string): ModelProvider {
  if ((FREE_EVOMAP_MODELS as readonly string[]).includes(model)) return "evomap";
  for (const [provider, models] of Object.entries(PROVIDER_MODELS)) {
    if (models.includes(model)) return provider as Exclude<ModelProvider, "evomap">;
  }
  return "evomap";
}

export function getAvailableModels(connectedProviders: ModelProvider[]): string[] {
  const models: string[] = [...FREE_EVOMAP_MODELS];
  for (const provider of connectedProviders) {
    if (provider === "evomap") continue;
    const extras = PROVIDER_MODELS[provider];
    if (extras) models.push(...extras);
  }
  return Array.from(new Set(models));
}

export function isModelAllowed(model: string, connectedProviders: ModelProvider[]): boolean {
  return getAvailableModels(connectedProviders).includes(model);
}
