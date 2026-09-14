import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import { generationRateLimit } from "../middleware/rate-limit";

import { promptEnhancerAgent } from "../services/agents/prompt-enhancer-agent";
import { resolveAiProvider, resolveDefaultModel } from "../services/ai/resolve-user-provider";

const enhanceSchema = z.object({
  prompt: z.string().trim().min(1, "prompt cannot be empty").max(4000),
  level: z.enum(["Standard", "Detailed", "Advanced"]).default("Standard"),
  creativity: z.number().min(0).max(100).default(40),
  targetModel: z.string().max(100).optional(),
});

export default async function promptsRoutes(server: FastifyInstance) {
  server.addHook("preHandler", generationRateLimit.handler());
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

        const [aiProvider, defaultModel] = await Promise.all([
          resolveAiProvider(server, user.sub),
          resolveDefaultModel(user.sub),
        ]);

        const result = await promptEnhancerAgent.execute(
          aiProvider,
          {
            rawPrompt: body.prompt,
            level: body.level,
            creativity: body.creativity,
            targetModel: body.targetModel || "general-purpose AI model",
          },
          defaultModel,
        );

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
