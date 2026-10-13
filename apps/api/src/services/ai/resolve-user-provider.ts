import type { FastifyInstance } from "fastify";

import { settingsService } from "../settings";

import { getAIProvider } from "./factory";
import { resolveServerProviderConfig } from "./provider-config";
import type { AIProvider } from "./types";

/**
 * Resolve which AI provider/key to use for ad-hoc (non-pipeline) agent calls:
 * prefer the user's own configured default provider, else fall back to the
 * server's general key — mirrors orchestrator.ts's BYOK-else-server-key rule.
 */
export async function resolveAiProvider(
  server: FastifyInstance,
  userId: string,
): Promise<AIProvider> {
  try {
    const providers = await settingsService.getUserAIProviders(userId);
    const usable = providers.find((p) => p.isEnabled && p.isDefault && p.apiKey)
      || providers.find((p) => p.isEnabled && p.apiKey);

    if (usable?.apiKey) {
      return getAIProvider(usable.providerId, usable.apiKey);
    }
  } catch (error) {
    // BYOK lookup is a personalization nicety, not a hard dependency —
    // fall through to the server key rather than fail the whole request.
    server.log.warn(error, "Failed to load user AI providers, falling back to server key");
  }

  const serverProvider = resolveServerProviderConfig();
  if (!serverProvider) {
    throw new Error(
      "No AI API key available. Add your AI provider key on the Agents page, or set GENERAL_API_KEY on the API server.",
    );
  }
  return getAIProvider(serverProvider.provider, serverProvider.apiKey);
}

/**
 * Resolve the user's preferred default AI model (Settings > Workspace
 * Preferences > Default AI Model), used for ad-hoc AI features that don't
 * let the user pick a model per-call — e.g. the domain-name brainstorm.
 * Returns undefined if unset; callers should fall back to the AI provider's
 * own default model in that case.
 */
export async function resolveDefaultModel(userId: string): Promise<string | undefined> {
  try {
    const settings = await settingsService.getUserSettings(userId);
    const model = settings.preferences?.defaultAiModel;
    return model && model.trim() ? model : undefined;
  } catch {
    // Same non-fatal treatment as resolveAiProvider — a missing model
    // preference should never block the request.
    return undefined;
  }
}
