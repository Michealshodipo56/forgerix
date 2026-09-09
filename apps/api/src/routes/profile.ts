import fs from "fs/promises";

import type { FastifyInstance, FastifyRequest } from "fastify";
import { z } from "zod";

import {
  profileService,
  listSessions,
  revokeSession,
  revokeOtherSessions,
  getSessionIdFromRefreshToken,
  syncGoogleAvatar,
} from "../services/user";

const updateProfileSchema = z.object({
  name: z.string().min(2).max(128).optional(),
  email: z.string().email().optional(),
  title: z.string().max(128).optional(),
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

  /**
   * Sync the avatar shown for this user from their linked Google account, if
   * any. Google-only backfills `image` at first account creation — this
   * keeps it current on every sign-in instead. Safe/idempotent to call
   * repeatedly; no-ops for users without a linked Google account.
   */
  await server.post("/auth/sync-google-avatar", async (request, reply) => {
    try {
      const userId = await requireAuth(request);
      const imageUrl = await syncGoogleAvatar(userId);
      return reply.send({ imageUrl });
    } catch (error) {
      return reply.status(401).send({
        error: error instanceof Error ? error.message : "Unauthorized",
      });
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
    // Credentials are owned by Neon Auth; changing a password must go through the
    // Neon Auth client on the web (authClient), not this API.
    try {
      await requireAuth(request);
    } catch {
      return reply.status(401).send({ error: "Unauthorized" });
    }
    return reply.status(400).send({
      error:
        "Password changes are managed by your account provider. Update your password from account settings.",
    });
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
