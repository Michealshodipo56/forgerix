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
  return availableModels.includes(model);
}

const DEFAULT_MODEL_PATTERNS = [
  /gpt[-\s]?6[-\s]?luna/i,
  /deepseek.*v4.*flash/i,
  /deepseek-v4-flash/i,
  /deepseek\/deepseek-v4/i,
  /evomap-deepseek-v4-flash/i,
  /deepseek.*flash/i,
  /deepseek-chat/i,
];

/** Prefer Luna when available, then DeepSeek Flash; retain saved assignments. */
export function pickDefaultModel(models: string[]): string {
  if (models.length === 0) return SOLE_MODEL_ID;

  for (const pattern of DEFAULT_MODEL_PATTERNS) {
    const match = models.find((id) => pattern.test(id));
    if (match) return match;
  }

  const deepseek = models.find((id) => /deepseek/i.test(id));
  if (deepseek) return deepseek;

  return models[0];
}
