import type { FastifyInstance } from "fastify";
import { z } from "zod";

import { apiRateLimit } from "../middleware/rate-limit";
import {
  inferProviderFromKey,
  isSupportedProvider,
  PROVIDER_BASE_URLS,
  resolveServerProviderConfig,
  type SupportedProvider,
} from "../services/ai/provider-config";
import { settingsService } from "../services/settings";

const providerSchema = z.enum([
  "evomap", "openrouter", "openai", "anthropic", "google",
  "groq", "deepseek", "agentrouter",
]);

type Model = { id: string; name: string };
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

    const payload = await response.json() as {
      data?: Array<{ id?: string; name?: string; display_name?: string }>;
      models?: Array<{
        name?: string;
        displayName?: string;
        supportedGenerationMethods?: string[];
      }>;
    };
    const listed = provider === "google"
      ? (payload.models || [])
          .filter((model) => model.supportedGenerationMethods?.includes("generateContent"))
          .map((model) => ({
            id: (model.name || "").replace(/^models\//, ""),
            name: model.displayName || (model.name || "").replace(/^models\//, ""),
          }))
      : (payload.data || []).map((model) => ({
          id: model.id || "",
          name: model.name || model.display_name || model.id || "",
        }));
    result.models = listed.filter((model) => model.id && !/^(whisper|tts-|text-embedding|dall-e)/i.test(model.id));
    result.validation = "valid";
    if (result.models.length === 0) result.message = "The key was accepted, but no compatible text models were returned.";
    return result;
  } catch {
    result.message = "Could not reach the provider to verify this key. It has not been marked invalid.";
    return result;
  }
}

export default async function modelsRoutes(server: FastifyInstance) {
  server.addHook("preValidation", async (request, _reply) => {
    try {
      await request.jwtVerify();
    } catch {
      // Optional auth: populate request.user if valid token, allow model detection if token is missing/refreshing
    }
  });
  server.addHook("preHandler", apiRateLimit.handler());

  server.post("/models/detect", async (request, reply) => {
    const parsed = z.object({
      apiKey: z.string().trim().min(1).max(512),
      provider: providerSchema.optional(),
    }).safeParse(request.body);
    if (!parsed.success) {
      return reply.code(400).send({ error: "Provide a supported provider and an API key between 1 and 512 characters." });
    }

    const provider = parsed.data.provider || inferProviderFromKey(parsed.data.apiKey);
    void reply.header("Cache-Control", "no-store");
    if (!provider) {
      return {
        success: true,
        provider: "unknown",
        models: [],
        validation: "unverified",
        message: "Select the provider that issued this key. Key prefixes are not reliable enough to guess safely.",
      } satisfies DetectionResult;
    }
    return listModels(parsed.data.apiKey, provider);
  });

  server.get("/models/general", async (request, reply) => {
    const user = request.user as { sub?: string } | undefined;
    if (user?.sub) {
      try {
        const providers = await settingsService.getUserAIProviders(user.sub);
        const savedProvider =
          providers.find((provider) => provider.isEnabled && provider.isDefault && provider.apiKey) ||
          providers.find((provider) => provider.isEnabled && provider.apiKey);
        if (
          savedProvider?.apiKey &&
          isSupportedProvider(savedProvider.providerId)
        ) {
          void reply.header("Cache-Control", "no-store");
          return {
            ...(await listModels(savedProvider.apiKey, savedProvider.providerId)),
            source: "account",
          } satisfies DetectionResult;
        }
      } catch (error) {
        server.log.warn({ err: error }, "Could not load saved provider for model listing");
      }
    }

    const config = resolveServerProviderConfig();
    void reply.header("Cache-Control", "no-store");
    if (!config) {
      return { success: true, provider: "unknown", models: [], validation: "unverified" } satisfies DetectionResult;
    }
    return {
      ...(await listModels(config.apiKey, config.provider)),
      source: "server",
    } satisfies DetectionResult;
  });
  await Promise.resolve();
}
