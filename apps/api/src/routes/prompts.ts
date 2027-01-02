import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import { generationRateLimit } from "../middleware/rate-limit";

import { promptEnhancerAgent } from "../services/agents/prompt-enhancer-agent";
import { resolveModelSelection } from "../services/ai/unified-catalog";
import { toUserFacingAIError } from "../services/ai/user-facing-error";

const enhanceSchema = z.object({
  prompt: z.string().trim().min(1, "prompt cannot be empty").max(4000),
  level: z.enum(["Standard", "Detailed", "Advanced"]).default("Standard"),
  creativity: z.number().min(0).max(100).default(40),
  targetModel: z.string().max(100).optional(),
  aiModel: z.string().max(512).optional(),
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

        const { aiProvider, model: defaultModel } = await resolveModelSelection(user.sub, body.aiModel);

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
            details: error.issues,
          });
        }

        server.log.error(error);
        return reply.code(500).send({
          success: false,
          error: toUserFacingAIError(error).replace(/^Document generation failed\./, "Prompt enhancement failed."),
        });
      }
    },
  );
}
