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
    case "groq":
    case "deepseek":
    case "agentrouter":
      return new OpenRouterProvider(apiKeyOverride, name);
    default:
      throw new Error(
        `Unsupported AI provider: "${providerName}". Supported providers are "openai", "anthropic", "openrouter", "google", "groq", "deepseek", "agentrouter", "evomap".`
      );
  }
}
