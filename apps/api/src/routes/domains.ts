import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";

import { checkDomainsAvailability, isSearchDomain } from "../services/domains/rdap-client";

const checkSchema = z.object({
  domains: z
    .array(z.string().trim().min(3).max(253).refine(isSearchDomain, "must be a valid second-level domain (for example, example.com)"))
    .min(1)
    .max(40),
});

/**
 * Typical registry/registrar retail pricing per TLD — reference only, not a
 * live quote from any specific registrar. Shown alongside a real-time
 * availability check so the number is honest about what it is: this app has
 * no registrar account or live pricing feed, same as how Namelix/Domainr
 * show a reference price and send you to checkout for the definitive one.
 */
/** Reference retail — not a live registrar quote. Shown only when RDAP confirms availability. */
const TLD_REFERENCE_PRICES: Record<string, string> = {
  com: "$12/yr",
  net: "$14/yr",
  org: "$13/yr",
  io: "$50/yr",
  ai: "$70/yr",
  dev: "$15/yr",
  app: "$14/yr",
  co: "$28/yr",
  xyz: "$12/yr",
  tech: "$50/yr",
};

function referencePriceFor(tld: string): string | null {
  return TLD_REFERENCE_PRICES[tld] || null;
}

export default async function domainsRoutes(server: FastifyInstance) {
  server.addHook("preValidation", async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch (_err) {
      void reply.status(401).send({ error: "Unauthorized" });
    }
  });

  /**
   * Check real domain availability (RDAP) for a batch of domain strings.
   * POST /api/v1/domains/check
   */
  await server.post(
    "/domains/check",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const body = checkSchema.parse(request.body);

        const results = await checkDomainsAvailability(body.domains);

        const data = results.map((r) => ({
          domain: r.domain,
          tld: r.tld,
          status: r.status,
          available: r.status === "available" ? true : r.status === "registered" ? false : null,
          verified: r.status !== "unverified",
          price: r.status === "available" ? referencePriceFor(r.tld) : null,
        }));

        return reply.send({ success: true, data });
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
          error: error instanceof Error ? error.message : "Internal server error",
        });
      }
    },
  );
}
