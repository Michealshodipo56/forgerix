import type { FastifyInstance } from "fastify";

import { profileService } from "../services/user";

/**
 * Authentication is handled by Neon Auth on the web app (sign-up, sign-in,
 * password reset, OAuth, session lifecycle). This API only *verifies* the Neon
 * Auth access token (see lib/auth/neon-auth.ts) — it does not mint tokens or own
 * credentials. The former password/OAuth/refresh routes have been removed.
 *
 * `/auth/me` returns the current user's merged profile (Neon Auth identity +
 * this app's user_profiles extension).
 */
export default async function authRoutes(server: FastifyInstance) {
  await server.get("/auth/me", async (request, reply) => {
    try {
      await request.jwtVerify();
      const { sub } = request.user;

      const profile = await profileService.getProfile(sub);
      if (!profile) return reply.status(404).send({ error: "User not found" });

      return reply.send({ user: profile });
    } catch {
      return reply.status(401).send({ error: "Unauthorized" });
    }
  });
}
