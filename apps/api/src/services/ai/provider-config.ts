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
export function resolveServerProviderConfig(): {
  provider: SupportedProvider;
  apiKey: string;
} | null {
  const generalKey = process.env.GENERAL_API_KEY;
  const configuredGeneralProvider = (process.env.GENERAL_API_PROVIDER || "").toLowerCase();
  if (
    usableKey(generalKey) &&
    isSupportedProvider(configuredGeneralProvider)
  ) {
    return { provider: configuredGeneralProvider, apiKey: generalKey };
  }

  const explicit: Array<[SupportedProvider, string | undefined]> = [
    ["openai", process.env.OPENAI_API_KEY],
    ["openrouter", process.env.OPENROUTER_API_KEY],
    ["anthropic", process.env.ANTHROPIC_API_KEY],
    ["google", process.env.GOOGLE_API_KEY || process.env.GEMINI_API_KEY],
    ["groq", process.env.GROQ_API_KEY],
    ["deepseek", process.env.DEEPSEEK_API_KEY],
    ["agentrouter", process.env.AGENTROUTER_API_KEY],
    ["evomap", process.env.EVOMAP_API_KEY],
  ];
  const match = explicit.find(([, key]) => usableKey(key));
  if (match) return { provider: match[0], apiKey: match[1] as string };

  if (usableKey(generalKey)) {
    const inferred = inferProviderFromKey(generalKey);
    if (inferred) return { provider: inferred, apiKey: generalKey };
  }

  return null;
}
