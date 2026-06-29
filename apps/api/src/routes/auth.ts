import { hash, compare } from "bcrypt";
import { eq } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { z } from "zod";

import { db } from "../db";
import { users } from "../db/schema";
import { redis } from "../redis";

const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  name: z.string().min(2),
});

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

export default function authRoutes(server: FastifyInstance) {
  server.post("/auth/register", async (request, reply) => {
    try {
      const data = registerSchema.parse(request.body);

      const existingUser = await db
        .select()
        .from(users)
        .where(eq(users.email, data.email))
        .limit(1);
      if (existingUser.length > 0) {
        return reply.status(400).send({ error: "Email already exists" });
      }

      const passwordHash = await hash(data.password, 10);

      const [newUser] = await db
        .insert(users)
        .values({
          email: data.email,
          passwordHash,
          name: data.name,
        })
        .returning({ id: users.id, email: users.email, name: users.name });

      return reply.status(201).send({ user: newUser });
    } catch (error) {
      server.log.error(error);
      return reply.status(400).send({ error: "Invalid registration data" });
    }
  });

  server.post("/auth/login", async (request, reply) => {
    try {
      const { email, password } = loginSchema.parse(request.body);

      const [user] = await db
        .select()
        .from(users)
        .where(eq(users.email, email))
        .limit(1);
      if (!user || !user.passwordHash) {
        return reply.status(401).send({ error: "Invalid email or password" });
      }

      const isValid = await compare(password, user.passwordHash);
      if (!isValid) {
        return reply.status(401).send({ error: "Invalid email or password" });
      }

      // Generate access & refresh tokens
      const accessToken = server.jwt.sign(
        { sub: user.id },
        { expiresIn: "15m" },
      );
      const refreshToken = server.jwt.sign(
        { sub: user.id, type: "refresh" },
        { expiresIn: "7d" },
      );

      // Store refresh token in redis for validity checking
      await redis.set(
        `refresh_token:${user.id}:${refreshToken}`,
        "valid",
        "EX",
        60 * 60 * 24 * 7,
      );

      void reply.setCookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });

      return reply.send({
        accessToken,
        user: { id: user.id, email: user.email, name: user.name },
      });
    } catch (error) {
      server.log.error(error);
      return reply.status(400).send({ error: "Invalid login data" });
    }
  });

  server.post("/auth/refresh", async (request, reply) => {
    try {
      const originRefreshToken = request.cookies.refreshToken;
      if (!originRefreshToken) {
        return reply.status(401).send({ error: "No refresh token" });
      }

      // Verify token
      const decoded = server.jwt.verify<{ sub: string; type: string }>(
        originRefreshToken,
      );
      if (decoded.type !== "refresh") {
        return reply.status(401).send({ error: "Invalid token type" });
      }

      // Check redis
      const isValid = await redis.get(
        `refresh_token:${decoded.sub}:${originRefreshToken}`,
      );
      if (!isValid) {
        return reply.status(401).send({ error: "Token revoked or expired" });
      }

      // Rotate token
      await redis.del(`refresh_token:${decoded.sub}:${originRefreshToken}`);

      const accessToken = server.jwt.sign(
        { sub: decoded.sub },
        { expiresIn: "15m" },
      );
      const refreshToken = server.jwt.sign(
        { sub: decoded.sub, type: "refresh" },
        { expiresIn: "7d" },
      );

      await redis.set(
        `refresh_token:${decoded.sub}:${refreshToken}`,
        "valid",
        "EX",
        60 * 60 * 24 * 7,
      );

      void reply.setCookie("refreshToken", refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        maxAge: 60 * 60 * 24 * 7,
      });

      return reply.send({ accessToken });
    } catch (error) {
      return reply
        .status(401)
        .send({ error: "Invalid or expired refresh token" });
    }
  });

  server.post("/auth/logout", async (request, reply) => {
    const refreshToken = request.cookies.refreshToken;
    if (refreshToken) {
      try {
        const decoded = server.jwt.verify<{ sub: string }>(refreshToken);
        await redis.del(`refresh_token:${decoded.sub}:${refreshToken}`);
      } catch (_e) {
        // Ignore parsing errors on logout
      }
    }
    void reply.clearCookie("refreshToken", { path: "/" });
    return reply.send({ success: true });
  });

  // Protected route
  server.get("/auth/me", async (request, reply) => {
    try {
      await request.jwtVerify();
      const decoded = request.user as { sub: string };

      const [user] = await db
        .select({
          id: users.id,
          email: users.email,
          name: users.name,
          role: users.role,
        })
        .from(users)
        .where(eq(users.id, decoded.sub))
        .limit(1);

      if (!user) return reply.status(404).send({ error: "User not found" });

      return reply.send({ user });
    } catch (err) {
      return reply.status(401).send({ error: "Unauthorized" });
    }
  });
}
