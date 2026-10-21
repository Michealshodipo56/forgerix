export type ModelProvider = "evomap";

export const SOLE_MODEL_ID = "evomap-deepseek-v4-flash";
export const SOLE_MODEL_LABEL = "DeepSeek V4 Flash";

export const FREE_EVOMAP_MODELS = [SOLE_MODEL_LABEL] as const;

export const DEFAULT_FREE_MODEL = SOLE_MODEL_LABEL;

export const PROVIDER_MODELS: Record<never, string[]> = {};

export function providerForModel(_model: string): ModelProvider {
  return "evomap";
}

export function getAvailableModels(_connectedProviders: ModelProvider[] = []): string[] {
  return [SOLE_MODEL_ID];
}

export function isModelAllowed(model: string, availableModels: string[]): boolean {
  return model === SOLE_MODEL_ID || availableModels.includes(SOLE_MODEL_ID);
}
