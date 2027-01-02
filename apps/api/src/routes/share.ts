import type { FastifyInstance } from "fastify";

/**
 * Public project links are not part of the current release. The supported share
 * flow creates a local document ZIP/text attachment, never a public URL.
 *
 * Retain explicit disabled responses for older clients instead of accidentally
 * publishing project details through unfinished legacy share-link handlers.
 * Enabling public links requires a separate, fully authorized feature release.
 */
export default async function shareRoutes(server: FastifyInstance) {
  const unavailable = async (_request: unknown, reply: import("fastify").FastifyReply) => {
    return reply.header("Cache-Control", "no-store").code(410).send({
      success: false,
      error: "Public project links are unavailable. Share documents as a file instead.",
    });
  };

  await server.route({ method: ["GET", "POST"], url: "/projects/:projectId/share", handler: unavailable });
  await server.route({ method: ["PATCH", "DELETE"], url: "/share/:linkId", handler: unavailable });
  await server.get("/share/:linkId/analytics", unavailable);
  await server.get("/public/share/:shareToken/info", unavailable);
  await server.post("/public/share/:shareToken/access", unavailable);
  await server.get("/public/share/:shareToken/project", unavailable);
}
