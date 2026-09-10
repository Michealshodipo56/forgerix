import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";

import { promptEnhancerAgent } from "../services/agents/prompt-enhancer-agent";
import { getAIProvider } from "../services/ai/factory";
import type { AIProvider } from "../services/ai/types";
import { settingsService } from "../services/settings";

const enhanceSchema = z.object({
  prompt: z.string().trim().min(1, "prompt cannot be empty").max(4000),
  level: z.enum(["Standard", "Detailed", "Advanced"]).default("Standard"),
  creativity: z.number().min(0).max(100).default(40),
  targetModel: z.string().max(100).optional(),
});

/**
 * Resolve which AI provider/key to use for ad-hoc (non-pipeline) agent calls:
 * prefer the user's own configured default provider, else fall back to the
 * server's general key — mirrors orchestrator.ts's BYOK-else-server-key rule.
 */
async function resolveAiProvider(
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

  const envKey = process.env.GENERAL_API_KEY || process.env.OPENROUTER_API_KEY || "";
  if (!envKey || envKey.includes("placeholder")) {
    throw new Error(
      "No AI API key available. Add your AI provider key on the Agents page, or set GENERAL_API_KEY on the API server.",
    );
  }
  return getAIProvider("openrouter", envKey);
}

export default async function promptsRoutes(server: FastifyInstance) {
  server.addHook("preValidation", async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch (_err) {
      void reply.status(401).send({ error: "Unauthorized" });
    }
  });

  /**
   * Enhance a rough prompt into a clear, structured, model-ready prompt.
   * POST /api/v1/prompts/enhance
   */
  await server.post(
    "/prompts/enhance",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const body = enhanceSchema.parse(request.body);
        const user = request.user as { sub: string };

        const aiProvider = await resolveAiProvider(server, user.sub);

        const result = await promptEnhancerAgent.execute(aiProvider, {
          rawPrompt: body.prompt,
          level: body.level,
          creativity: body.creativity,
          targetModel: body.targetModel || "general-purpose AI model",
        });

        return reply.send({
          success: true,
          data: result,
        });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(400).send({
            success: false,
            error: "Validation error",
            details: error.errors,
          });
        }

        server.log.error(error);
        return reply.code(500).send({
          success: false,
          error: error instanceof Error ? error.message : "Internal server error",
        });
      }
    },
  );
}
