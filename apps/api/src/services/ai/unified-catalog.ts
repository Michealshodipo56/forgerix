import { isSupportedProvider, listServerProviderConfigs, PROVIDER_BASE_URLS, type SupportedProvider } from "./provider-config";
import { parseProviderModels } from "./model-catalog";
import { settingsService } from "../settings";
import { getAIProvider } from "./factory";

type Model = { id: string; name: string };

/** Exact text-capable model IDs, used only when a server's authenticated
 * catalog actually advertises them. Never infer a model from its display name. */
const DEEPSEEK_TEXT_PREFERENCE: Partial<Record<SupportedProvider, readonly string[]>> = {
  deepseek: ["deepseek-flash", "deepseek-v4-flash", "deepseek-v4-pro"],
  evomap: ["evomap-deepseek-flash", "evomap-deepseek-v4-flash", "deepseek-flash", "deepseek-v4-flash", "evomap-deepseek-v4-pro", "deepseek-v4-pro"],
  openrouter: ["deepseek/deepseek-flash", "deepseek/deepseek-v4-flash", "deepseek/deepseek-v4-pro"],
};

function deepSeekRank(provider: SupportedProvider, modelId: string): number {
  const index = DEEPSEEK_TEXT_PREFERENCE[provider]?.indexOf(modelId) ?? -1;
  return index < 0 ? Infinity : (modelId.includes("flash") ? index : 100 + index);
}

/** Prefer genuinely discovered DeepSeek text models, then the verified stable
 * EvoMap fallback. Account-owned models and explicit selections are untouched. */
export function orderModelCatalog(models: Model[], provider: SupportedProvider, source: "account" | "server"): Model[] {
  if (source !== "server") return models;
  let preferredIndex = -1;
  let bestRank = Infinity;
  models.forEach((model, index) => {
    const rank = deepSeekRank(provider, model.id);
    if (rank < bestRank) { bestRank = rank; preferredIndex = index; }
  });
  if (preferredIndex < 0 && provider === "evomap") {
    preferredIndex = models.findIndex(model => model.id === "evomap-glm-5.1");
  }
  if (preferredIndex <= 0) return models;
  return [models[preferredIndex], ...models.slice(0, preferredIndex), ...models.slice(preferredIndex + 1)];
}
type Validation = "valid" | "invalid" | "unverified";

interface DetectionResult {
  success: boolean;
  provider: SupportedProvider | "unknown";
  models: Model[];
  validation: Validation;
  message?: string;
  source?: "account" | "server";
}

export async function listModels(key: string, provider: SupportedProvider): Promise<DetectionResult> {
  const result: DetectionResult = {
    success: true,
    provider,
    models: [],
    validation: "unverified",
  };

  const headers: Record<string, string> = { Authorization: `Bearer ${key}` };
  let url = `${PROVIDER_BASE_URLS[provider]}/models`;
  if (provider === "anthropic") {
    delete headers.Authorization;
    headers["x-api-key"] = key;
    headers["anthropic-version"] = "2023-06-01";
  } else if (provider === "google") {
    // Keep the key out of URLs, logs, and referrer headers.
    delete headers.Authorization;
    headers["x-goog-api-key"] = key;
    url = "https://generativelanguage.googleapis.com/v1beta/models";
  }

  try {
    if (provider === "openrouter") {
      // Its models catalog is public; validate the key separately first.
      const keyResponse = await fetch("https://openrouter.ai/api/v1/key", {
        headers,
        signal: AbortSignal.timeout(10000),
        redirect: "error",
      });
      if (!keyResponse.ok) {
        result.validation = keyResponse.status === 401 ? "invalid" : "unverified";
        result.message = result.validation === "invalid" ? "OpenRouter rejected this key." : "OpenRouter key validation is temporarily unavailable.";
        return result;
      }
      result.validation = "valid";
    }

    const response = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(10000),
      redirect: "error",
    });
    if (!response.ok) {
      if (result.validation !== "valid") {
        result.validation = response.status === 401 ? "invalid" : "unverified";
      }
      result.message = result.validation === "invalid"
        ? `${provider} rejected this key.`
        : `${provider} model listing is temporarily unavailable.`;
      return result;
    }

    const payload = await response.json();
    result.validation = "valid";
    result.models = parseProviderModels(provider, payload);
    if (result.models.length === 0) {
      result.message = "This key is valid, but the provider returned no models.";
    }
    return result;
  } catch {
    result.message = "Could not reach the provider to verify this key. It has not been marked invalid.";
    return result;
  }
}


async function credentials(userId?: string) {
  const saved = userId ? await settingsService.getUserAIProviders(userId, true) : [];
  const account = saved.flatMap(p => p.isEnabled && p.apiKey && isSupportedProvider(p.providerId)
    ? [{ source: "account" as const, credentialId: p.id, provider: p.providerId, apiKey: p.apiKey }] : []);
  const platform = listServerProviderConfigs().map(p => ({ ...p, source: "server" as const, credentialId: p.provider }));
  return [...account, ...platform];
}

export async function getUnifiedCatalog(userId?: string) {
  const entries = await credentials(userId);
  const results = await Promise.all(entries.map(async entry => {
    const result = await listModels(entry.apiKey, entry.provider);
    return orderModelCatalog(result.models, entry.provider, entry.source).map(model => ({
      id: `${entry.source}:${entry.credentialId}:${model.id}`,
      modelId: model.id, provider: entry.provider, source: entry.source,
      name: `${model.name} · ${entry.provider} · ${entry.source === "account" ? "Your key" : "Platform"}`,
    }));
  }));
  const catalog = results.flat();
  // An explicitly configured dedicated DeepSeek provider can be listed after
  // the existing general EvoMap key. Prefer its verified text model only within
  // the platform segment; preserve the account segment and all model identities.
  const firstServer = catalog.findIndex(model => model.source === "server");
  let preferred = -1;
  let bestRank = Infinity;
  catalog.forEach((model, index) => {
    if (model.source !== "server") return;
    const rank = deepSeekRank(model.provider, model.modelId);
    if (rank < bestRank) { bestRank = rank; preferred = index; }
  });
  if (firstServer >= 0 && preferred > firstServer) {
    return [...catalog.slice(0, firstServer), catalog[preferred], ...catalog.slice(firstServer, preferred), ...catalog.slice(preferred + 1)];
  }
  return catalog;
}

export async function resolveModelSelection(userId: string, selection?: string) {
  const entries = await credentials(userId);
  const match = selection?.match(/^(account|server):([^:]+):(.+)$/);
  if (match) {
    const credential = entries.find(p => p.source === match[1] && p.credentialId === match[2]);
    if (!credential) throw new Error("Selected AI credential is no longer available.");
    const catalog = await listModels(credential.apiKey, credential.provider);
    if (!catalog.models.some(m => m.id === match[3])) throw new Error("Selected model is unavailable for this credential.");
    return { aiProvider: getAIProvider(credential.provider, credential.apiKey), model: match[3], provider: credential.provider };
  }
  const catalog = await getUnifiedCatalog(userId);
  const matches = selection ? catalog.filter(m => m.modelId === selection) : catalog.slice(0, 1);
  if (matches.length !== 1) throw new Error("Select an available AI model in Agents / API.");
  const selected = matches[0];
  const credential = entries.find(p => selected.id === `${p.source}:${p.credentialId}:${selected.modelId}`)!;
  return { aiProvider: getAIProvider(credential.provider, credential.apiKey), model: selected.modelId, provider: credential.provider };
}
