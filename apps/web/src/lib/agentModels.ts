export type ModelProvider = "openai" | "anthropic" | "google" | "evomap";

/** Free-tier EvoMap / General models available for agent selection. */
export const FREE_EVOMAP_MODELS = [
  "Gemini 3.1 Pro",
  "Claude Opus 4.8",
  "Claude Opus 4.7",
  "GLM 5.2",
  "GPT 5.6 Luna",
  "GPT 5.6 Sol",
  "GPT 5.6 Terra",
  "DeepSeek V4 Flash",
  "GLM 5.1",
  "Kimi K2.6",
] as const;

export const DEFAULT_FREE_MODEL = FREE_EVOMAP_MODELS[0];

/** Models unlocked when the matching provider API key is connected. */
export const PROVIDER_MODELS: Record<Exclude<ModelProvider, "evomap">, string[]> = {
  openai: ["GPT 5.6 Luna", "GPT 5.6 Sol", "GPT 5.6 Terra", "Gpt 5.4", "gpt-4o", "gpt-4o-mini"],
  anthropic: ["Claude Opus 4.8", "Claude Opus 4.7", "claude-3-5-sonnet", "claude-3-haiku"],
  google: ["Gemini 3.1 Pro", "GLM 5.2", "gemini-1.5-pro", "gemini-1.5-flash"],
};

export function providerForModel(model: string): ModelProvider {
  if (model.startsWith("Claude")) return "anthropic";
  if (model.startsWith("Gemini")) return "google";
  if (model.startsWith("GPT") || model.startsWith("gpt") || model.startsWith("Gpt")) return "openai";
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
