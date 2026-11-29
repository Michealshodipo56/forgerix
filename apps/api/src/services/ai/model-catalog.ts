import type { SupportedProvider } from "./provider-config";
import { SOLE_MODEL_ID, SOLE_MODEL_NAME } from "./sole-model";

export type CatalogModel = { id: string; name: string };

const DEFAULT_MODEL_PATTERNS = [
  /deepseek.*v4.*flash/i,
  /deepseek-v4-flash/i,
  /deepseek\/deepseek-v4/i,
  /evomap-deepseek-v4-flash/i,
  /deepseek.*flash/i,
  /deepseek-chat/i,
];

/** Strip accidental URL pastes and prefer an embedded OpenRouter key when present. */
export function sanitizeApiKey(raw: string): string {
  const trimmed = raw.trim();
  const openRouterV1 = trimmed.match(/sk-or-v1-[A-Za-z0-9_-]+/);
  if (openRouterV1) return openRouterV1[0];
  const openRouter = trimmed.match(/sk-or-[A-Za-z0-9_-]+/);
  if (openRouter) return openRouter[0];

  const embeddedOpenRouter = trimmed.match(/openrouter\.ai\/keys([a-z0-9_-]+)/i);
  if (embeddedOpenRouter) {
    const body = embeddedOpenRouter[1];
    if (body.startsWith("sk-or")) return body;
    return `sk-or-v1-${body}`;
  }

  const stripped = trimmed.replace(/https?:\/\/\S+/gi, "").trim();
  if (stripped !== trimmed) {
    const nestedV1 = stripped.match(/sk-or-v1-[A-Za-z0-9_-]+/);
    if (nestedV1) return nestedV1[0];
    const nested = stripped.match(/sk-or-[A-Za-z0-9_-]+/);
    if (nested) return nested[0];
  }

  return stripped;
}

export function parseProviderModels(
  provider: SupportedProvider,
  payload: unknown,
): CatalogModel[] {
  if (!payload || typeof payload !== "object") return [];

  if (provider === "google") {
    const models =
      (payload as { models?: Array<{ name?: string; displayName?: string }> }).models ?? [];
    return models
      .map((model) => {
        const id = (model.name || "").replace(/^models\//, "");
        return {
          id,
          name: model.displayName || id,
        };
      })
      .filter((model) => model.id.length > 0);
  }

  if (provider === "anthropic") {
    const data =
      (payload as { data?: Array<{ id?: string; display_name?: string; name?: string }> }).data ??
      [];
    return data
      .map((model) => ({
        id: model.id || "",
        name: model.display_name || model.name || model.id || "",
      }))
      .filter((model) => model.id.length > 0);
  }

  const record = payload as {
    data?: Array<{ id?: string; name?: string; displayName?: string }>;
    models?: Array<{ id?: string; name?: string; displayName?: string }>;
  };
  const data = record.data ?? record.models ?? [];
  return data
    .map((model) => {
      const id = (model.id || "").replace(/^models\//, "");
      return {
        id,
        name: model.name || model.displayName || id,
      };
    })
    .filter((model) => model.id.length > 0);
}

export function pickDefaultModel(models: CatalogModel[]): string {
  if (models.length === 0) return SOLE_MODEL_ID;

  for (const pattern of DEFAULT_MODEL_PATTERNS) {
    const match = models.find(
      (model) => pattern.test(model.id) || pattern.test(model.name),
    );
    if (match) return match.id;
  }

  const deepseek = models.find((model) => /deepseek/i.test(model.id));
  if (deepseek) return deepseek.id;

  return models[0].id;
}

export function fallbackModelList(): CatalogModel[] {
  return [{ id: SOLE_MODEL_ID, name: SOLE_MODEL_NAME }];
}
