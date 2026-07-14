import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";

import { shareService } from "../services/share";
import type { CreateShareLinkOptions, ShareLinkAccessRequest } from "../services/share/types";

const createShareLinkSchema = z.object({
  access: z.enum(["view", "comment", "edit"]).default("view"),
  password: z.string().optional(),
  expiresAt: z.string().datetime().optional(),
  allowedEmails: z.array(z.string().email()).optional().default([]),
});

const updateShareLinkSchema = z.object({
  access: z.enum(["view", "comment", "edit"]).optional(),
  password: z.string().nullable().optional(),
  expiresAt: z.string().datetime().nullable().optional(),
  allowedEmails: z.array(z.string().email()).optional(),
  isActive: z.boolean().optional(),
});

const accessShareLinkSchema = z.object({
  password: z.string().optional(),
  email: z.string().email().optional(),
});

export default async function shareRoutes(server: FastifyInstance) {
  const authenticate = async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      await request.jwtVerify();
    } catch (_err) {
      void reply.status(401).send({ error: "Unauthorized" });
    }
  };

  /**
   * Create share link (authenticated)
   * POST /api/v1/projects/:projectId/share
   */
  await server.post(
    "/projects/:projectId/share",
    {
      preValidation: [authenticate],
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const { projectId } = request.params as { projectId: string };
        const data = createShareLinkSchema.parse(request.body);

        const options: CreateShareLinkOptions = {
          projectId,
          access: data.access,
          password: data.password,
          expiresAt: data.expiresAt ? new Date(data.expiresAt) : undefined,
          allowedEmails: data.allowedEmails,
        };

        const shareLink = await shareService.createShareLink(user.sub, options);

        return reply.send({
          success: true,
          data: shareLink,
        });
      } catch (error) {
        server.log.error(error);
        if (error instanceof z.ZodError) {
          return reply.code(400).send({
            success: false,
            error: "Invalid share link options",
            details: error.errors,
          });
        }
        return reply.code(400).send({
          success: false,
          error: error instanceof Error ? error.message : "Failed to create share link",
        });
      }
    }
  );

  /**
   * Get project share links (authenticated, owner only)
   * GET /api/v1/projects/:projectId/share
   */
  await server.get(
    "/projects/:projectId/share",
    {
      preValidation: [authenticate],
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const { projectId } = request.params as { projectId: string };

        const shareLinks = await shareService.getProjectShareLinks(projectId, user.sub);

        return reply.send({
          success: true,
          data: shareLinks,
        });
      } catch (error) {
        server.log.error(error);
        return reply.code(400).send({
          success: false,
          error: error instanceof Error ? error.message : "Failed to get share links",
        });
      }
    }
  );

  /**
   * Update share link (authenticated, owner only)
   * PATCH /api/v1/share/:linkId
   */
  await server.patch(
    "/share/:linkId",
    {
      preValidation: [authenticate],
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const { linkId } = request.params as { linkId: string };
        const updates = updateShareLinkSchema.parse(request.body);

        const processedUpdates: any = { ...updates };
        if (updates.expiresAt !== undefined) {
          processedUpdates.expiresAt = updates.expiresAt ? new Date(updates.expiresAt) : null;
        }

        const updatedLink = await shareService.updateShareLink(linkId, user.sub, processedUpdates);

        return reply.send({
          success: true,
          data: updatedLink,
        });
      } catch (error) {
        server.log.error(error);
        if (error instanceof z.ZodError) {
          return reply.code(400).send({
            success: false,
            error: "Invalid update data",
            details: error.errors,
          });
        }
        return reply.code(400).send({
          success: false,
          error: error instanceof Error ? error.message : "Failed to update share link",
        });
      }
    }
  );

  /**
   * Delete share link (authenticated, owner only)
   * DELETE /api/v1/share/:linkId
   */
  await server.delete(
    "/share/:linkId",
    {
      preValidation: [authenticate],
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const { linkId } = request.params as { linkId: string };

        await shareService.deleteShareLink(linkId, user.sub);

        return reply.send({
          success: true,
          message: "Share link deleted successfully",
        });
      } catch (error) {
        server.log.error(error);
        return reply.code(400).send({
          success: false,
          error: error instanceof Error ? error.message : "Failed to delete share link",
        });
      }
    }
  );

  /**
   * Get share link analytics (authenticated, owner only)
   * GET /api/v1/share/:linkId/analytics
   */
  await server.get(
    "/share/:linkId/analytics",
    {
      preValidation: [authenticate],
    },
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const { linkId } = request.params as { linkId: string };

        const analytics = await shareService.getShareLinkAnalytics(linkId, user.sub);

        return reply.send({
          success: true,
          data: analytics,
        });
      } catch (error) {
        server.log.error(error);
        return reply.code(400).send({
          success: false,
          error: error instanceof Error ? error.message : "Failed to get analytics",
        });
      }
    }
  );

  // PUBLIC ROUTES (No authentication required)

  /**
   * Get public share link info (no auth required)
   * GET /api/v1/public/share/:shareToken/info
   */
  await server.get(
    "/public/share/:shareToken/info",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { shareToken } = request.params as { shareToken: string };

        const info = await shareService.getSharedProjectInfo(shareToken);

        return reply.send({
          success: true,
          data: info,
        });
      } catch (error) {
        server.log.error(error);
        return reply.code(404).send({
          success: false,
          error: error instanceof Error ? error.message : "Share link not found",
        });
      }
    }
  );

  /**
   * Access shared project (no auth required)
   * POST /api/v1/public/share/:shareToken/access
   */
  await server.post(
    "/public/share/:shareToken/access",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { shareToken } = request.params as { shareToken: string };
        const data = accessShareLinkSchema.parse(request.body);

        // Get client info
        const clientIP = request.ip;
        const userAgent = request.headers["user-agent"];

        const accessRequest: ShareLinkAccessRequest = {
          shareToken,
          password: data.password,
          email: data.email,
          ipAddress: clientIP,
          userAgent,
        };

        const accessInfo = await shareService.accessSharedProject(accessRequest);

        return reply.send({
          success: true,
          data: accessInfo,
        });
      } catch (error) {
        server.log.error(error);
        if (error instanceof z.ZodError) {
          return reply.code(400).send({
            success: false,
            error: "Invalid access request",
            details: error.errors,
          });
        }
        return reply.code(403).send({
          success: false,
          error: error instanceof Error ? error.message : "Access denied",
        });
      }
    }
  );

  /**
   * Get shared project data (no auth required, but needs valid access)
   * GET /api/v1/public/share/:shareToken/project
   */
  await server.get(
    "/public/share/:shareToken/project",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { shareToken } = request.params as { shareToken: string };
        const { password } = request.query as { password?: string };

        // Get client info
        const clientIP = request.ip;
        const userAgent = request.headers["user-agent"];

        // Verify access first
        const accessRequest: ShareLinkAccessRequest = {
          shareToken,
          password,
          ipAddress: clientIP,
          userAgent,
        };

        const accessInfo = await shareService.accessSharedProject(accessRequest);

        // Get project documents (this would need to be implemented)
        // For now, return basic project info
        return reply.send({
          success: true,
          data: {
            project: {
              id: accessInfo.projectId,
              title: accessInfo.projectTitle,
              description: accessInfo.projectDescription,
            },
            access: accessInfo.access,
            owner: accessInfo.owner,
            permissions: {
              canEdit: accessInfo.canEdit,
              canComment: accessInfo.canComment,
            },
            documents: [], // Would be populated with actual documents
          },
        });
      } catch (error) {
        server.log.error(error);
        return reply.code(403).send({
          success: false,
          error: error instanceof Error ? error.message : "Access denied",
        });
      }
    }
  );

  // Add authentication hook registration
  server.decorate("authenticate", authenticate);
}
