import "./load-env";
import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import multipart from "@fastify/multipart";
import Fastify from "fastify";

import { db } from "./db";
import { registerNeonAuth } from "./lib/auth/neon-auth";
import { initSentry, captureApiError } from "./lib/sentry";
import { auditLogger } from "./middleware/audit-log";
import { globalRateLimit, authRateLimit } from "./middleware/rate-limit";
import { redis } from "./redis";
import authRoutes from "./routes/auth";
import billingRoutes from "./routes/billing";
import documentRoutes from "./routes/documents";
import domainsRoutes from "./routes/domains";
import exportRoutes from "./routes/export";
import generationRoutes from "./routes/generation";
import healthRoutes from "./routes/health";
import profileRoutes from "./routes/profile";
import projectRoutes from "./routes/projects";
import modelsRoutes from "./routes/models";
import namingRoutes from "./routes/naming";
import notificationRoutes from "./routes/notifications";
import promptsRoutes from "./routes/prompts";
import repositoryExportRoutes from "./routes/repository-export";
import settingsRoutes from "./routes/settings";
import shareRoutes from "./routes/share";
import teamsRoutes from "./routes/teams";

initSentry();

const server = Fastify({
  logger: {
    serializers: {
      req(request: {
        method?: string;
        url?: string;
        hostname?: string;
        ip?: string;
        socket?: { remotePort?: number };
      }) {
        return {
          method: request.method,
          url: request.url?.split("?", 1)[0],
          hostname: request.hostname,
          remoteAddress: request.ip,
          remotePort: request.socket?.remotePort,
        };
      },
    },
  },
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
    // Test Redis connection (with timeout so unreachable hosts don't block startup)
    server.log.info("Testing Redis connection...");
    await Promise.race([
      redis.ping(),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("Redis ping timed out")), 5000),
      ),
    ]);
    server.log.info("✓ Redis connection OK");
  } catch (error) {
    if (process.env.NODE_ENV === "production") {
      server.log.error({ err: error }, "Redis connection failed");
      throw new Error("Failed to connect to Redis. Check REDIS_URL and ensure Redis is running.");
    }
    server.log.warn(
      { err: error },
      "Redis unavailable in development — continuing without Redis (run `docker compose -f docker-compose.dev.yml up -d redis` for local Redis)",
    );
  }
};

const start = async () => {
  try {
    // Validate dependencies before starting server
    await validateDependencies();

    await server.register(cors, {
      origin: (origin, callback) => {
        const allowed = new Set<string>([
          "http://localhost:3000",
          "http://localhost:3001",
          "http://127.0.0.1:3000",
          "http://127.0.0.1:3001",
        ]);

        for (const entry of (process.env.WEB_URL || "").split(",")) {
          const trimmed = entry.trim();
          if (trimmed) allowed.add(trimmed);
        }

        if (process.env.NODE_ENV === "development") {
          callback(null, true);
          return;
        }

        if (!origin || allowed.has(origin)) {
          callback(null, true);
          return;
        }

        callback(new Error(`CORS blocked for origin: ${origin}`), false);
      },
      credentials: true,
    });

    // Neon Auth verifies bearer access tokens (JWKS/EdDSA) and decorates
    // request.user / request.jwtVerify(). The web app owns the auth lifecycle.
    registerNeonAuth(server);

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
    await server.register(profileRoutes, { prefix: "/api/v1" });
    await server.register(projectRoutes, { prefix: "/api/v1" });
    await server.register(generationRoutes, { prefix: "/api/v1" });
    await server.register(documentRoutes, { prefix: "/api/v1" });
    await server.register(exportRoutes, { prefix: "/api/v1" });
    await server.register(repositoryExportRoutes, { prefix: "/api/v1" });
    await server.register(shareRoutes, { prefix: "/api/v1" });
    await server.register(settingsRoutes, { prefix: "/api/v1" });
    await server.register(billingRoutes, { prefix: "/api/v1" });
    await server.register(modelsRoutes, { prefix: "/api/v1" });
    await server.register(promptsRoutes, { prefix: "/api/v1" });
    await server.register(namingRoutes, { prefix: "/api/v1" });
    await server.register(notificationRoutes, { prefix: "/api/v1" });
    await server.register(domainsRoutes, { prefix: "/api/v1" });
    await server.register(teamsRoutes, { prefix: "/api/v1" });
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
