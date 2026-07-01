import cookie from "@fastify/cookie";
import cors from "@fastify/cors";
import jwt from "@fastify/jwt";
import { config } from "dotenv";
import Fastify from "fastify";

import authRoutes from "./routes/auth";
import projectRoutes from "./routes/projects";
import generationRoutes from "./routes/generation";
import documentRoutes from "./routes/documents";

config();

const server = Fastify({
  logger: true,
});

const start = async () => {
  try {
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

    // Register routes
    await server.register(authRoutes, { prefix: "/api/v1" });
    await server.register(projectRoutes, { prefix: "/api/v1" });
    await server.register(generationRoutes, { prefix: "/api/v1" });
    await server.register(documentRoutes, { prefix: "/api/v1" });

    server.get("/health", async (_request, _reply) => {
      return { status: "ok", timestamp: new Date().toISOString() };
    });

    const port = parseInt(process.env.PORT || "3001", 10);
    await server.listen({ port, host: "0.0.0.0" });
    console.log(`Server listening on port ${port}`);
  } catch (err) {
    server.log.error(err);
    process.exit(1);
  }
};

void start();
