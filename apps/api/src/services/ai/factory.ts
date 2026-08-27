import { AnthropicProvider } from "./anthropic";
import { OpenAIProvider } from "./openai";
import { OpenRouterProvider } from "./openrouter";
import type { AIProvider } from "./types";

export function getAIProvider(providerName: string, apiKeyOverride?: string): AIProvider {
  const name = providerName.toLowerCase();

  switch (name) {
    case "openai":
      return new OpenAIProvider(apiKeyOverride);
    case "anthropic":
      return new AnthropicProvider(apiKeyOverride);
    case "openrouter":
    case "evomap":
    case "google":
      return new OpenRouterProvider(apiKeyOverride);
    default:
      throw new Error(
        `Unsupported AI provider: "${providerName}". Supported providers are "openai", "anthropic", "openrouter", "google", "evomap".`
      );
  }
}
