/** Convert provider-specific failures into concise guidance suitable for UI.
 * Keep the raw exception in server logs, but never make users decode vendor
 * wording, stack-oriented prefixes, or billing URLs. */
export function toUserFacingAIError(error: unknown): string {
  const message = error instanceof Error ? error.message : String(error || "");
  if (/Required prompt rules unavailable/i.test(message)) {
    return "The document rules are missing from this deployment. Restore the AgentPrompt files on the API server, then try again.";
  }
  if (/empty model response/i.test(message)) {
    return "The AI provider returned no document text. Retry the failed document or select another available model.";
  }
  if (/output was truncated|document must contain|document missing or empty section/i.test(message)) {
    return "The AI returned an incomplete document that did not follow the required structure. Try generating it again.";
  }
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
    return `This ${provider} key cannot use the selected model. Choose a model available to this key in Agents / API, then try again.`;
  }
  if (/rate limit|too many requests|HTTP 429/i.test(message)) {
    return `${provider} is temporarily rate-limiting requests. Wait a moment or choose another provider, then try again.`;
  }
  if (/No AI API key/i.test(message)) {
    return "No AI API key is configured. Add a provider key in Agents / API, then try again.";
  }
  if (/HTTP 5\d\d|model provider returned a temporary error/i.test(message)) {
    return "The selected AI model is temporarily unavailable from its provider. Select another available model, or try again later.";
  }
  if (/timeout|timed out|could not reach|network|fetch failed/i.test(message)) {
    return `PromptForge could not reach ${provider}. Check the connection and try again.`;
  }

  return "Document generation failed. Check the selected API key and model in Agents / API, then try again.";
}
