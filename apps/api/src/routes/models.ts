import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import { apiRateLimit } from "../middleware/rate-limit";

// Model lists per provider — shown as fallback if live fetch fails
const EVOMAP_MODELS = [
  { id: "Gemini 3.1 Pro", name: "Gemini 3.1 Pro" },
  { id: "DeepSeek V4 Flash", name: "DeepSeek V4 Flash" },
  { id: "Claude Opus 4.8", name: "Claude Opus 4.8" },
  { id: "Claude Opus 4.7", name: "Claude Opus 4.7" },
  { id: "GLM 5.2", name: "GLM 5.2" },
  { id: "GPT 5.6 Luna", name: "GPT 5.6 Luna" },
  { id: "GPT 5.6 Sol", name: "GPT 5.6 Sol" },
  { id: "GPT 5.6 Terra", name: "GPT 5.6 Terra" },
];

const OPENAI_MODELS = [
  { id: "gpt-4o", name: "GPT-4o" },
  { id: "gpt-4o-mini", name: "GPT-4o Mini" },
  { id: "gpt-4-turbo", name: "GPT-4 Turbo" },
  { id: "gpt-3.5-turbo", name: "GPT-3.5 Turbo" },
];

const ANTHROPIC_MODELS = [
  { id: "claude-3-5-sonnet-20241022", name: "Claude 3.5 Sonnet" },
  { id: "claude-3-5-haiku-20241022", name: "Claude 3.5 Haiku" },
  { id: "claude-3-opus-20240229", name: "Claude 3 Opus" },
];

const GOOGLE_MODELS = [
  { id: "gemini-1.5-pro", name: "Gemini 1.5 Pro" },
  { id: "gemini-1.5-flash", name: "Gemini 1.5 Flash" },
  { id: "gemini-2.0-flash", name: "Gemini 2.0 Flash" },
];

function detectProvider(apiKey: string): string {
  if (!apiKey || apiKey === "") return "unknown";
  if (apiKey.startsWith("sk-evomap-")) return "evomap";
  if (apiKey.startsWith("sk-ant-")) return "anthropic";
  if (apiKey.startsWith("AIza")) return "google";
  // OpenRouter keys start with sk-or-
  if (apiKey.startsWith("sk-or-")) return "openrouter";
  // OpenAI keys start with sk- but not sk-ant-, sk-evomap-, sk-or-
  if (apiKey.startsWith("sk-")) return "openai";
  return "unknown";
}

async function fetchModelsFromProvider(
  apiKey: string,
  providerType: string
): Promise<{ id: string; name: string }[]> {
  try {
    if (providerType === "evomap") {
      const baseUrl = process.env.EVOMAP_BASE_URL || "https://api.evomap.ai/v1";
      const response = await fetch(`${baseUrl}/models`, {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
      });
      if (!response.ok) {
        return [];
      }
      const data = await response.json() as { data?: { id: string; name?: string }[] };
      if (data.data && data.data.length > 0) {
        return data.data.map((m) => ({ id: m.id, name: m.name || m.id }));
      }
      return [];
    }

    if (providerType === "openai") {
      const response = await fetch("https://api.openai.com/v1/models", {
        headers: {
          Authorization: `Bearer ${apiKey}`,
          "Content-Type": "application/json",
        },
      });
      if (response.ok) {
        const data = await response.json() as { data?: { id: string }[] };
        if (data.data) {
          return data.data
            .filter((m) => m.id.startsWith("gpt-"))
            .map((m) => ({ id: m.id, name: m.id }));
        }
      }
      return [];
    }

    if (providerType === "anthropic") {
      // Anthropic has no public models list — validate key with a lightweight call
      const response = await fetch("https://api.anthropic.com/v1/models", {
        headers: {
          "x-api-key": apiKey,
          "anthropic-version": "2023-06-01",
        },
      });
      if (!response.ok) return [];
      const data = await response.json() as { data?: { id: string; display_name?: string }[] };
      if (data.data && data.data.length > 0) {
        return data.data.map((m) => ({ id: m.id, name: m.display_name || m.id }));
      }
      return ANTHROPIC_MODELS;
    }

    if (providerType === "google") {
      const response = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models?key=${encodeURIComponent(apiKey)}`,
      );
      if (!response.ok) return [];
      const data = await response.json() as { models?: { name?: string; displayName?: string }[] };
      if (data.models && data.models.length > 0) {
        return data.models.map((m) => {
          const id = (m.name || "").replace(/^models\//, "") || m.displayName || "gemini";
          return { id, name: m.displayName || id };
        });
      }
      return [];
    }

    if (providerType === "openrouter") {
      const response = await fetch("https://openrouter.ai/api/v1/models", {
        headers: {
          Authorization: `Bearer ${apiKey}`,
        },
      });
      if (response.ok) {
        const data = await response.json() as { data?: { id: string; name?: string }[] };
        if (data.data) {
          return data.data.map((m) => ({ id: m.id, name: m.name || m.id }));
        }
      }
      return [];
    }
  } catch {
    // Fall through to fallback
  }

  return [];
}

export default async function modelsRoutes(server: FastifyInstance) {
  server.addHook("preValidation", async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch {
      return reply.code(401).send({ error: "Unauthorized" });
    }
  });
  server.addHook("preHandler", apiRateLimit.handler());
  /**
   * Detect provider and list available models for an API key
   * POST /api/v1/models/detect
   * Body: { apiKey: string }
   */
  server.post(
    "/models/detect",
    async (request: FastifyRequest, reply: FastifyReply) => {
      const parsed = z.object({ apiKey: z.string().trim().min(1).max(512) }).safeParse(request.body);
      if (!parsed.success) {
        return reply.code(400).send({
          success: false,
          error: "Provide an API key between 1 and 512 characters.",
        });
      }

      const trimmedKey = parsed.data.apiKey;
      const provider = detectProvider(trimmedKey);
      const models = await fetchModelsFromProvider(trimmedKey, provider);

      return reply.send({
        success: true,
        provider,
        models,
      });
    }
  );

  /**
   * Get server's general API key models (no key needed, uses env key)
   * GET /api/v1/models/general
   */
  server.get(
    "/models/general",
    async (_request: FastifyRequest, reply: FastifyReply) => {
      const generalKey = process.env.GENERAL_API_KEY || process.env.OPENROUTER_API_KEY;
      if (!generalKey || generalKey.includes("placeholder")) {
        return reply.send({ success: true, provider: "none", models: [] });
      }

      const provider = detectProvider(generalKey);
      const models = await fetchModelsFromProvider(generalKey, provider);

      return reply.send({
        success: true,
        provider,
        models,
      });
    }
  );
}
