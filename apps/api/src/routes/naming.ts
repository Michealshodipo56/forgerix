import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";
import { generationRateLimit } from "../middleware/rate-limit";

import { namingAgent, UnusableNamingOutputError } from "../services/agents/naming-agent";
import { resolveModelSelection } from "../services/ai/unified-catalog";
import { toUserFacingAIError } from "../services/ai/user-facing-error";

const NAME_STYLES = [
  "Auto",
  "Brandable",
  "Evocative",
  "Short phrase",
  "Compound",
  "Alternate spelling",
  "Non-English",
  "Real words",
] as const;

const suggestSchema = z.object({
  idea: z.string().trim().min(10, "idea must be at least 10 characters").max(4000),
  category: z.string().max(100).optional(),
  style: z.enum(NAME_STYLES).optional(),
  randomness: z.enum(["Low", "Medium", "High"]).optional(),
  candidateCount: z.number().int().min(4).max(20).optional(),
  aiModel: z.string().max(512).optional(),
});

export default async function namingRoutes(server: FastifyInstance) {
  server.addHook("preHandler", generationRateLimit.handler());
  server.addHook("preValidation", async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch (_err) {
      void reply.status(401).send({ error: "Unauthorized" });
    }
  });

  /**
   * Suggest a brandable project name (and candidate domains) for an idea.
   * POST /api/v1/naming/suggest
   */
  await server.post(
    "/naming/suggest",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const body = suggestSchema.parse(request.body);
        const user = request.user as { sub: string };

        const { aiProvider, model: defaultModel } = await resolveModelSelection(user.sub, body.aiModel);

        const result = await namingAgent.execute(
          aiProvider,
          {
            idea: body.idea,
            category: body.category,
            style: body.style,
            randomness: body.randomness,
            candidateCount: body.candidateCount,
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
            error: error.errors[0]?.message ?? "Check your brainstorm settings.",
            details: error.errors,
          });
        }

        server.log.error(error);
        if (error instanceof UnusableNamingOutputError) {
          return reply.code(502).send({
            success: false,
            error: "The model didn’t return usable name suggestions. Try again or select another model in Brainstorm settings.",
          });
        }

        const message = toUserFacingAIError(error);
        return reply.code(500).send({
          success: false,
          error: message.startsWith("Document generation failed.")
            ? "Name brainstorming failed. Try again or select another model in Brainstorm settings."
            : message,
        });
      }
    },
  );
}
