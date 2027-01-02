import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";

import {
  getOrCreateMyTeam,
  createInvite,
  getInvitePreview,
  acceptInvite,
  removeMember,
  updateMemberRole,
} from "../services/team";

const createInviteSchema = z.object({
  email: z.string().email().max(255).optional().or(z.literal("")),
  role: z.enum(["editor", "viewer"]).default("editor"),
});

const updateMemberRoleSchema = z.object({
  role: z.enum(["editor", "viewer"]),
});

export default async function teamsRoutes(server: FastifyInstance) {
  server.addHook("preValidation", async (request, reply) => {
    void reply.header("Cache-Control", "private, no-store");
    try {
      await request.jwtVerify();
    } catch (_err) {
      void reply.status(401).send({ error: "Unauthorized" });
    }
  });

  /**
   * Get (or lazily create) the caller's personal workspace and its members.
   * GET /api/v1/teams/me
   */
  await server.get("/teams/me", async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = request.user as { sub: string };
      const data = await getOrCreateMyTeam(user.sub);
      return reply.send({ success: true, data });
    } catch (error) {
      server.log.error(error);
      return reply.code(500).send({
        success: false,
        error: error instanceof Error ? error.message : "Internal server error",
      });
    }
  });

  /**
   * Create an invite link for the caller's workspace (owner only).
   * POST /api/v1/teams/invite
   */
  await server.post("/teams/invite", async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const user = request.user as { sub: string };
      const body = createInviteSchema.parse(request.body);
      const result = await createInvite(user.sub, {
        email: body.email || undefined,
        role: body.role,
      });
      return reply.code(201).send({ success: true, data: result });
    } catch (error) {
      if (error instanceof z.ZodError) {
        return reply.code(400).send({ success: false, error: "Validation error", details: error.errors });
      }
      return reply.code(400).send({
        success: false,
        error: error instanceof Error ? error.message : "Failed to create invite",
      });
    }
  });

  /**
   * Preview an invite before accepting it (still requires being logged in).
   * GET /api/v1/teams/invite/:inviteId
   */
  await server.get(
    "/teams/invite/:inviteId",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { inviteId } = request.params as { inviteId: string };
        const preview = await getInvitePreview(inviteId);
        return reply.send({ success: true, data: preview });
      } catch (error) {
        return reply.code(404).send({
          success: false,
          error: error instanceof Error ? error.message : "Invite not found",
        });
      }
    },
  );

  /**
   * Accept an invite as the caller.
   * POST /api/v1/teams/invite/:inviteId/accept
   */
  await server.post(
    "/teams/invite/:inviteId/accept",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const { inviteId } = request.params as { inviteId: string };
        const result = await acceptInvite(inviteId, user.sub);
        return reply.send({ success: true, data: result });
      } catch (error) {
        return reply.code(400).send({
          success: false,
          error: error instanceof Error ? error.message : "Failed to accept invite",
        });
      }
    },
  );

  /**
   * Change a member's role (owner only).
   * PATCH /api/v1/teams/members/:memberId
   */
  await server.patch(
    "/teams/members/:memberId",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const { memberId } = request.params as { memberId: string };
        const body = updateMemberRoleSchema.parse(request.body);
        const updated = await updateMemberRole(user.sub, memberId, body.role);
        return reply.send({ success: true, data: updated });
      } catch (error) {
        if (error instanceof z.ZodError) {
          return reply.code(400).send({ success: false, error: "Validation error", details: error.errors });
        }
        return reply.code(400).send({
          success: false,
          error: error instanceof Error ? error.message : "Failed to update member",
        });
      }
    },
  );

  /**
   * Remove a member (owner only).
   * DELETE /api/v1/teams/members/:memberId
   */
  await server.delete(
    "/teams/members/:memberId",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const { memberId } = request.params as { memberId: string };
        await removeMember(user.sub, memberId);
        return reply.send({ success: true });
      } catch (error) {
        return reply.code(400).send({
          success: false,
          error: error instanceof Error ? error.message : "Failed to remove member",
        });
      }
    },
  );
}
