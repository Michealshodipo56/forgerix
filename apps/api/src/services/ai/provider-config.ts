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
