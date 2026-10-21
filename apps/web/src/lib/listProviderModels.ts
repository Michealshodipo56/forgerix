export type ListedModel = { id: string; name: string };

const PROVIDER_BASE_URLS = {
  evomap: "https://api.evomap.ai/v1",
  openrouter: "https://openrouter.ai/api/v1",
  openai: "https://api.openai.com/v1",
  anthropic: "https://api.anthropic.com/v1",
  google: "https://generativelanguage.googleapis.com/v1beta/openai",
  groq: "https://api.groq.com/openai/v1",
  deepseek: "https://api.deepseek.com",
  agentrouter: "https://co.agentrouter.org/v1",
} as const;

export type SupportedProvider = keyof typeof PROVIDER_BASE_URLS;

export function inferProviderFromKey(key: string): SupportedProvider | null {
  if (key.startsWith("sk-evomap-")) return "evomap";
  if (key.startsWith("sk-or-")) return "openrouter";
  if (key.startsWith("sk-ant-")) return "anthropic";
  if (key.startsWith("AIza")) return "google";
  if (key.startsWith("gsk_")) return "groq";
  if (key.startsWith("sk-proj-") || key.startsWith("sk-svcacct-")) return "openai";
  return null;
}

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

  return trimmed.replace(/https?:\/\/\S+/gi, "").trim();
}

function asModelList(value: unknown): ListedModel[] {
  if (!Array.isArray(value)) return [];
  return value
    .map((item) => {
      if (!item || typeof item !== "object") return null;
      const record = item as { id?: string; name?: string; display_name?: string; displayName?: string };
      const id = (record.id || "").replace(/^models\//, "");
      if (!id) return null;
      return {
        id,
        name: record.name || record.display_name || record.displayName || id,
      };
    })
    .filter((model): model is ListedModel => Boolean(model));
}

export function parseProviderModels(payload: unknown): ListedModel[] {
  if (!payload || typeof payload !== "object") return [];
  const record = payload as {
    data?: unknown;
    models?: unknown;
  };

  const fromData = asModelList(record.data);
  if (fromData.length > 0) return fromData;

  if (Array.isArray(record.models)) {
    const googleStyle = record.models
      .map((item) => {
        if (!item || typeof item !== "object") return null;
        const model = item as { name?: string; displayName?: string; id?: string };
        const id = (model.id || model.name || "").replace(/^models\//, "");
        if (!id) return null;
        return { id, name: model.displayName || id };
      })
      .filter((model): model is ListedModel => Boolean(model));
    if (googleStyle.length > 0) return googleStyle;
  }

  return [];
}

export async function listProviderModels(
  rawKey: string,
  hintedProvider?: string,
): Promise<{
  success: boolean;
  provider: string;
  models: ListedModel[];
  validation: "valid" | "invalid" | "unverified";
  message?: string;
}> {
  const apiKey = sanitizeApiKey(rawKey);
  const provider =
    (hintedProvider && hintedProvider in PROVIDER_BASE_URLS
      ? hintedProvider
      : inferProviderFromKey(apiKey)) as SupportedProvider | null;

  if (!provider) {
    return {
      success: true,
      provider: "unknown",
      models: [],
      validation: "unverified",
      message: "Select the provider that issued this key.",
    };
  }

  const headers: Record<string, string> = { Authorization: `Bearer ${apiKey}` };
  let url = `${PROVIDER_BASE_URLS[provider]}/models`;
  if (provider === "anthropic") {
    delete headers.Authorization;
    headers["x-api-key"] = apiKey;
    headers["anthropic-version"] = "2023-06-01";
  } else if (provider === "google") {
    delete headers.Authorization;
    headers["x-goog-api-key"] = apiKey;
    url = "https://generativelanguage.googleapis.com/v1beta/models";
  }

  try {
    if (provider === "openrouter") {
      const keyResponse = await fetch("https://openrouter.ai/api/v1/key", {
        headers,
        signal: AbortSignal.timeout(15000),
        redirect: "error",
      });
      if (!keyResponse.ok) {
        const invalid = keyResponse.status === 401;
        return {
          success: true,
          provider,
          models: [],
          validation: invalid ? "invalid" : "unverified",
          message: invalid
            ? "OpenRouter rejected this key."
            : "OpenRouter key validation is temporarily unavailable.",
        };
      }
    }

    const response = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(20000),
      redirect: "error",
    });
    if (!response.ok) {
      const invalid = response.status === 401 || response.status === 403;
      return {
        success: true,
        provider,
        models: [],
        validation: invalid ? "invalid" : "unverified",
        message: invalid
          ? `${provider} rejected this key.`
          : `${provider} model listing is temporarily unavailable.`,
      };
    }

    const models = parseProviderModels(await response.json());
    return {
      success: true,
      provider,
      models,
      validation: "valid",
      message: models.length === 0 ? "This key is valid, but the provider returned no models." : undefined,
    };
  } catch {
    return {
      success: true,
      provider,
      models: [],
      validation: "unverified",
      message: "Could not reach the provider to list models.",
    };
  }
}
