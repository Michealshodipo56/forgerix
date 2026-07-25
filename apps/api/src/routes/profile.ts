import fs from "fs/promises";

import { compare } from "bcrypt";
import { eq } from "drizzle-orm";
import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";

import {
  profileService,
  listSessions,
  revokeSession,
  revokeOtherSessions,
  getSessionIdFromRefreshToken,
} from "../services/user";

const updateProfileSchema = z.object({
  name: z.string().min(2).max(128).optional(),
  email: z.string().email().optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8),
});

async function requireAuth(request: FastifyRequest): Promise<string> {
  await request.jwtVerify();
  return (request.user as { sub: string }).sub;
}

async function getCurrentSessionId(
  request: FastifyRequest,
  userId: string,
): Promise<string | null> {
  const refreshToken = request.cookies.refreshToken;
  if (!refreshToken) return null;
  return getSessionIdFromRefreshToken(userId, refreshToken);
}

export default async function profileRoutes(server: FastifyInstance) {
  await server.get("/avatars/:filename", async (request, reply) => {
    const { filename } = request.params as { filename: string };
    const filePath = profileService.getAvatarPath(filename);

    if (!filePath) {
      return reply.status(400).send({ error: "Invalid filename" });
    }

    try {
      const data = await fs.readFile(filePath);
      const ext = filename.split(".").pop()?.toLowerCase();
      const mime =
        ext === "png"
          ? "image/png"
          : ext === "webp"
            ? "image/webp"
            : "image/jpeg";
      return reply.type(mime).send(data);
    } catch {
      return reply.status(404).send({ error: "Avatar not found" });
    }
  });

  await server.get("/auth/profile", async (request, reply) => {
    try {
      const userId = await requireAuth(request);
      const profile = await profileService.getProfile(userId);
      if (!profile) return reply.status(404).send({ error: "User not found" });
      return reply.send({ user: profile });
    } catch {
      return reply.status(401).send({ error: "Unauthorized" });
    }
  });

  await server.patch("/auth/profile", async (request, reply) => {
    try {
      const userId = await requireAuth(request);
      const data = updateProfileSchema.parse(request.body);
      const profile = await profileService.updateProfile(userId, data);
      return reply.send({ user: profile });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to update profile";
      return reply.status(400).send({ error: message });
    }
  });

  await server.post("/auth/change-password", async (request, reply) => {
    try {
      const userId = await requireAuth(request);
      const { currentPassword, newPassword } = changePasswordSchema.parse(
        request.body,
      );
      await profileService.changePassword(userId, currentPassword, newPassword);
      return reply.send({ success: true });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to change password";
      return reply.status(400).send({ error: message });
    }
  });

  await server.post("/auth/avatar", async (request, reply) => {
    try {
      const userId = await requireAuth(request);
      const file = await request.file();

      if (!file) {
        return reply.status(400).send({ error: "No file uploaded" });
      }

      const buffer = await file.toBuffer();
      const profile = await profileService.saveAvatar(
        userId,
        buffer,
        file.mimetype,
      );

      return reply.send({ user: profile });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to upload avatar";
      return reply.status(400).send({ error: message });
    }
  });

  await server.delete("/auth/avatar", async (request, reply) => {
    try {
      const userId = await requireAuth(request);
      const profile = await profileService.deleteAvatar(userId);
      return reply.send({ user: profile });
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Failed to remove avatar";
      return reply.status(400).send({ error: message });
    }
  });

  await server.get("/auth/sessions", async (request, reply) => {
    try {
      const userId = await requireAuth(request);
      const currentSessionId = await getCurrentSessionId(request, userId);
      const sessions = await listSessions(userId);

      return reply.send({
        sessions: sessions.map((s) => ({
          id: s.id,
          deviceName: s.deviceName,
          ipAddress: s.ipAddress,
          createdAt: s.createdAt,
          lastActiveAt: s.lastActiveAt,
          isCurrent: s.id === currentSessionId,
        })),
      });
    } catch {
      return reply.status(401).send({ error: "Unauthorized" });
    }
  });

  await server.delete("/auth/sessions/:sessionId", async (request, reply) => {
    try {
      const userId = await requireAuth(request);
      const { sessionId } = request.params as { sessionId: string };
      const currentSessionId = await getCurrentSessionId(request, userId);

      if (sessionId === currentSessionId) {
        return reply
          .status(400)
          .send({ error: "Cannot revoke your current session" });
      }

      const revoked = await revokeSession(userId, sessionId);
      if (!revoked) {
        return reply.status(404).send({ error: "Session not found" });
      }

      return reply.send({ success: true });
    } catch {
      return reply.status(401).send({ error: "Unauthorized" });
    }
  });

  await server.delete("/auth/sessions", async (request, reply) => {
    try {
      const userId = await requireAuth(request);
      const currentSessionId = await getCurrentSessionId(request, userId);

      if (!currentSessionId) {
        return reply.status(400).send({ error: "No active session found" });
      }

      const revoked = await revokeOtherSessions(userId, currentSessionId);
      return reply.send({ success: true, revoked });
    } catch {
      return reply.status(401).send({ error: "Unauthorized" });
    }
  });
}
