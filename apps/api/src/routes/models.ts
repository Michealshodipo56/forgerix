import type { FastifyInstance } from "fastify";
import { z } from "zod";

import { apiRateLimit } from "../middleware/rate-limit";
import {
  inferProviderFromKey,
} from "../services/ai/provider-config";
import {
  sanitizeApiKey,
} from "../services/ai/model-catalog";

const providerSchema = z.enum([
  "evomap", "openrouter", "openai", "anthropic", "google",
  "groq", "deepseek", "agentrouter",
]);

import { listModels, getUnifiedCatalog } from "../services/ai/unified-catalog";
export { listModels } from "../services/ai/unified-catalog";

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

    const apiKey = sanitizeApiKey(parsed.data.apiKey);
    const provider = parsed.data.provider || inferProviderFromKey(apiKey);
    void reply.header("Cache-Control", "no-store");
    if (!provider) {
      return {
        success: true,
        provider: "unknown",
        models: [],
        validation: "unverified",
        message: "Select the provider that issued this key. Key prefixes are not reliable enough to guess safely.",
      };
    }
    return listModels(apiKey, provider);
  });

  server.get("/models/general", async (request, reply) => {
    void reply.header("Cache-Control", "no-store");
    const user = request.user as { sub?: string } | undefined;
    const models = await getUnifiedCatalog(user?.sub);
    return { success: true, provider: "multiple", models, validation: "valid",
      message: models.length ? undefined : "No available AI models. Configure an API key." };
  });
  await Promise.resolve();
}
