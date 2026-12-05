export const PROVIDER_BASE_URLS = {
  evomap: process.env.EVOMAP_BASE_URL || "https://api.evomap.ai/v1",
  openrouter: "https://openrouter.ai/api/v1",
  openai: "https://api.openai.com/v1",
  anthropic: "https://api.anthropic.com/v1",
  google: "https://generativelanguage.googleapis.com/v1beta/openai",
  groq: "https://api.groq.com/openai/v1",
  deepseek: "https://api.deepseek.com",
  agentrouter: "https://co.agentrouter.org/v1",
} as const;

export type SupportedProvider = keyof typeof PROVIDER_BASE_URLS;

export function isSupportedProvider(value: string): value is SupportedProvider {
  return Object.prototype.hasOwnProperty.call(PROVIDER_BASE_URLS, value);
}

/** Only unambiguous prefixes are safe to auto-route. Never send a key to an
 * unrelated vendor to guess where it belongs. */
export function inferProviderFromKey(key: string): SupportedProvider | null {
  if (key.startsWith("sk-evomap-")) return "evomap";
  if (key.startsWith("sk-or-")) return "openrouter";
  if (key.startsWith("sk-ant-")) return "anthropic";
  if (key.startsWith("AIza")) return "google";
  if (key.startsWith("gsk_")) return "groq";
  if (key.startsWith("sk-proj-") || key.startsWith("sk-svcacct-")) return "openai";
  return null;
}

function usableKey(value: string | undefined): value is string {
  return Boolean(value && !/placeholder|your[_-]?key|changeme/i.test(value));
}

/** Resolve a server-managed credential without guessing an ambiguous key's
 * vendor. GENERAL_API_PROVIDER can explicitly identify a general key; otherwise
 * only an unambiguous prefix is used before falling back to provider-specific
 * environment variables. */
export function listServerProviderConfigs(): Array<{ provider: SupportedProvider; apiKey: string }> {
  const configs = new Map<SupportedProvider, string>();
  const entries: Array<[SupportedProvider, string | undefined]> = [
    ["openai", process.env.OPENAI_API_KEY], ["openrouter", process.env.OPENROUTER_API_KEY],
    ["anthropic", process.env.ANTHROPIC_API_KEY], ["google", process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY],
    ["groq", process.env.GROQ_API_KEY], ["deepseek", process.env.DEEPSEEK_API_KEY],
    ["agentrouter", process.env.AGENTROUTER_API_KEY], ["evomap", process.env.EVOMAP_API_KEY],
  ];
  const generalKey = process.env.GENERAL_API_KEY;
  const hint = (process.env.GENERAL_API_PROVIDER || "").toLowerCase();
  if (usableKey(generalKey)) {
    const provider = isSupportedProvider(hint) ? hint : inferProviderFromKey(generalKey);
    // An explicitly configured shared key is the sole platform credential.
    // Account-owned credentials are resolved separately by the unified catalog.
    if (provider) return [{ provider, apiKey: generalKey }];
    // An unrecognized shared key must not silently route to another vendor.
    return [];
  }
  for (const [provider, key] of entries) {
    if (usableKey(key) && !configs.has(provider)) configs.set(provider, key);
  }
  return [...configs].map(([provider, apiKey]) => ({ provider, apiKey }));
}

export function resolveServerProviderConfig(): { provider: SupportedProvider; apiKey: string } | null {
  return listServerProviderConfigs()[0] || null;
}
