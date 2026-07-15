import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import multipart from "@fastify/multipart";
import { config } from "dotenv";
import Fastify from "fastify";

import authRoutes from "./routes/auth";
import oauthRoutes from "./routes/oauth";
import profileRoutes from "./routes/profile";
import projectRoutes from "./routes/projects";
import generationRoutes from "./routes/generation";
import documentRoutes from "./routes/documents";
import exportRoutes from "./routes/export";
import shareRoutes from "./routes/share";
import settingsRoutes from "./routes/settings";
import billingRoutes from "./routes/billing";
import healthRoutes from "./routes/health";
import { globalRateLimit, authRateLimit } from "./middleware/rate-limit";
import { auditLogger } from "./middleware/audit-log";
import { initSentry, captureApiError } from "./lib/sentry";
import { db } from "./db";
import { redis } from "./redis";

config();

initSentry();

const server = Fastify({
  logger: true,
  pluginTimeout: 60000,
});

// Global error handler - catches all unhandled errors
server.setErrorHandler((error, request, reply) => {
  server.log.error(error);

  captureApiError(error, {
    url: request.url,
    method: request.method,
    statusCode: (error as { statusCode?: number }).statusCode,
  });

  const statusCode = (error as { statusCode?: number }).statusCode || 500;
  const message = process.env.NODE_ENV === "production" 
    ? "Internal server error" 
    : (error as Error).message;

  reply.code(statusCode).send({
    success: false,
    error: message,
    ...(process.env.NODE_ENV !== "production" && { stack: (error as Error).stack }),
  });
});

const validateDependencies = async () => {
  try {
    // Test database connection
    server.log.info("Testing database connection...");
    await db.execute("SELECT 1");
    server.log.info("✓ Database connection OK");
  } catch (error) {
    server.log.error({ err: error }, "Database connection failed");
    throw new Error("Failed to connect to database. Check DATABASE_URL and ensure PostgreSQL is running.");
  }

  try {
    // Test Redis connection
    server.log.info("Testing Redis connection...");
    await redis.ping();
    server.log.info("✓ Redis connection OK");
  } catch (error) {
    server.log.error({ err: error }, "Redis connection failed");
    throw new Error("Failed to connect to Redis. Check REDIS_URL and ensure Redis is running.");
  }
};

const start = async () => {
  try {
    // Validate dependencies before starting server
    await validateDependencies();

    await server.register(cors, {
      origin: process.env.WEB_URL || "http://localhost:3000",
      credentials: true,
    });

    await server.register(jwt, {
      secret: process.env.JWT_SECRET || "super-secret-key-change-in-production",
    });

    await server.register(cookie, {
      secret: process.env.COOKIE_SECRET || "super-secret-cookie-key",
      hook: "onRequest",
    });

    await server.register(multipart, {
      limits: { fileSize: 2 * 1024 * 1024 },
    });

    // Security middleware
    server.addHook("onRequest", auditLogger.middleware());
    server.addHook("preHandler", globalRateLimit.handler());

    // Register routes
    await server.register(authRoutes, { prefix: "/api/v1" });
    await server.register(oauthRoutes, { prefix: "/api/v1" });
    await server.register(profileRoutes, { prefix: "/api/v1" });
    await server.register(projectRoutes, { prefix: "/api/v1" });
    await server.register(generationRoutes, { prefix: "/api/v1" });
    await server.register(documentRoutes, { prefix: "/api/v1" });
    await server.register(exportRoutes, { prefix: "/api/v1" });
    await server.register(shareRoutes, { prefix: "/api/v1" });
    await server.register(settingsRoutes, { prefix: "/api/v1" });
    await server.register(billingRoutes, { prefix: "/api/v1" });
    await server.register(healthRoutes);

    const port = parseInt(process.env.PORT || "3001", 10);
    await server.listen({ port, host: "0.0.0.0" });
    console.log(`Server listening on port ${port}`);
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
};

void start();
