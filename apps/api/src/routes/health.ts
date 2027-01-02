import { totalmem } from "node:os";

import { sql } from "drizzle-orm";
import { type FastifyPluginAsync } from "fastify";

import { db } from "../db/index.js";
import { redis } from "../redis/index.js";
import { DOCUMENT_GENERATION_REVISION } from "../services/pipeline/direct-documents";

interface HealthCheck {
  status: "healthy" | "degraded" | "unhealthy";
  timestamp: string;
  version: string;
  documentGeneration: string;
  uptime: number;
  services: {
    database: {
      status: "healthy" | "unhealthy";
      responseTime?: number;
      error?: string;
    };
    redis: {
      status: "healthy" | "unhealthy";
      responseTime?: number;
      error?: string;
    };
    memory: {
      used: number;
      total: number;
      percentage: number;
    };
  };
}

const healthRoutes: FastifyPluginAsync = async (fastify) => {
  // Basic health check
  await fastify.get("/health", async (_request, reply) => {
    const healthCheck: HealthCheck = {
      status: "healthy",
      timestamp: new Date().toISOString(),
      version: process.env.npm_package_version || "1.0.0",
      documentGeneration: DOCUMENT_GENERATION_REVISION,
      uptime: Math.floor(process.uptime()),
      services: {
        database: { status: "healthy" },
        redis: { status: "healthy" },
        memory: {
          used: 0,
          total: 0,
          percentage: 0,
        },
      },
    };

    // Check database
    try {
      const dbStart = Date.now();
      await db.execute(sql`SELECT 1`);
      healthCheck.services.database.responseTime = Date.now() - dbStart;
    } catch (error) {
      healthCheck.services.database.status = "unhealthy";
      healthCheck.services.database.error =
        error instanceof Error ? error.message : "Unknown error";
      healthCheck.status = "unhealthy";
    }

    // Check Redis
    try {
      const redisStart = Date.now();
      await redis.ping();
      healthCheck.services.redis.responseTime = Date.now() - redisStart;
    } catch (error) {
      healthCheck.services.redis.status = "unhealthy";
      healthCheck.services.redis.error =
        error instanceof Error ? error.message : "Unknown error";
      healthCheck.status =
        healthCheck.status === "unhealthy" ? "unhealthy" : "degraded";
    }

    // Check memory usage
    const memUsage = process.memoryUsage();
    const constrainedMemory = process.constrainedMemory?.() || 0;
    const memoryLimit = constrainedMemory > 0 ? constrainedMemory : totalmem();
    healthCheck.services.memory = {
      used: Math.round(memUsage.rss / 1024 / 1024), // MB
      total: Math.round(memoryLimit / 1024 / 1024), // MB
      percentage: Math.round((memUsage.rss / memoryLimit) * 100),
    };

    // Determine overall status based on service health
    if (healthCheck.services.database.status === "unhealthy") {
      healthCheck.status = "unhealthy";
    } else if (healthCheck.services.redis.status === "unhealthy") {
      healthCheck.status = "degraded";
    }

    // Memory pressure check
    if (healthCheck.services.memory.percentage > 90) {
      healthCheck.status = "degraded";
    }

    const statusCode =
      healthCheck.status === "healthy"
        ? 200
        : healthCheck.status === "degraded"
          ? 200
          : 503;

    return reply.status(statusCode).send(healthCheck);
  });

  // Detailed metrics endpoint
  await fastify.get("/metrics", async (_request, reply) => {
    const metrics = {
      timestamp: new Date().toISOString(),
      system: {
        uptime: Math.floor(process.uptime()),
        memory: process.memoryUsage(),
        cpu: process.cpuUsage(),
        nodeVersion: process.version,
        platform: process.platform,
        arch: process.arch,
      },
      application: {
        version: process.env.npm_package_version || "1.0.0",
        environment: process.env.NODE_ENV || "development",
        port: process.env.PORT || 3001,
      },
    };

    return reply.send(metrics);
  });

  // Ready check for container orchestration
  await fastify.get("/ready", async (_request, reply) => {
    try {
      // Check critical dependencies
      await db.execute(sql`SELECT 1`);
      await redis.ping();

      return reply.status(200).send({
        status: "ready",
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      return reply.status(503).send({
        status: "not ready",
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      });
    }
  });

  // Liveness check for container orchestration
  await fastify.get("/alive", async (_request, reply) => {
    return reply.status(200).send({
      status: "alive",
      timestamp: new Date().toISOString(),
      uptime: Math.floor(process.uptime()),
    });
  });
};

export default healthRoutes;
