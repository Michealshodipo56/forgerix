/** Normalize both new and previously stored provider errors before they reach
 * the generation UI. */
export function formatGenerationError(message: string): string {
  if (/failed query:|params:.*generation_jobs/i.test(message)) return "Generation stopped due to an internal processing error. Completed documents are retained. Retry the unfinished documents.";
  const provider = /anthropic/i.test(message)
    ? "Anthropic"
    : /openrouter/i.test(message)
      ? "OpenRouter"
      : /google|gemini/i.test(message)
        ? "Google AI"
        : /groq/i.test(message)
          ? "Groq"
          : /deepseek/i.test(message)
            ? "DeepSeek"
            : /agentrouter/i.test(message)
              ? "AgentRouter"
              : /evomap/i.test(message)
                ? "EvoMap"
                : /openai/i.test(message)
                  ? "OpenAI"
                  : "AI provider";

  if (/no credits|credits remaining|insufficient[_ ]quota|billing/i.test(message)) {
    return `${provider} has no API credits remaining. Add credits or choose another funded API key in Agents / API, then try again.`;
  }
  if (/unauthorized|invalid (?:api )?key|invalid token|authentication failed|HTTP 401/i.test(message)) {
    return `The ${provider} API key was rejected. Replace it in Agents / API with a valid key, then try again.`;
  }
  if (/access denied|not allowed to use model|model.*(?:denied|unavailable)|HTTP 403/i.test(message)) {
    return `This ${provider} key cannot use the selected model. Choose an available model in Agents / API, then try again.`;
  }
  if (/rate limit|too many requests|HTTP 429/i.test(message)) {
    return `${provider} is temporarily rate-limiting requests. Wait a moment or choose another provider, then try again.`;
  }
  if (/No AI API key/i.test(message)) {
    return "No AI API key is configured. Add a provider key in Agents / API, then try again.";
  }
  return message;
}
