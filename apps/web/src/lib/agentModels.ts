export type ModelProvider = "evomap" | "deepseek" | "openrouter" | "openai" | "anthropic" | "google" | "groq" | "agentrouter";

const providers: readonly ModelProvider[] = ["evomap", "deepseek", "openrouter", "openai", "anthropic", "google", "groq", "agentrouter"];

export function providerForModel(model: string, catalogProvider?: string): ModelProvider {
  const provider = catalogProvider || model.match(/^server:([^:]+):/)?.[1];
  return providers.find(value => value === provider) ?? "evomap";
}

/** Respect the authenticated catalog order. Empty catalog has no default. */
export function pickDefaultModel(models: string[]): string {
  return models[0] ?? "";
}
