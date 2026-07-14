import { eq, desc } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { z } from "zod";

import { db } from "../db";
import { projects } from "../db/schema";

const createProjectSchema = z.object({
  title: z.string().min(1).max(256),
  description: z.string().min(1),
  techPreferences: z.record(z.any()).optional().default({}),
  scaleTarget: z
    .enum(["small", "medium", "large", "enterprise"])
    .optional()
    .default("medium"),
  isPublic: z.boolean().optional().default(false),
});

const updateProjectSchema = createProjectSchema.partial();

export default async function projectRoutes(server: FastifyInstance) {
  // Add authentication hook for all project routes
  server.addHook("preValidation", async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch (_err) {
      void reply.status(401).send({ error: "Unauthorized" });
    }
  });

  await server.get("/projects", async (request, reply) => {
    try {
      const user = request.user as { sub: string };

      const userProjects = await db
        .select()
        .from(projects)
        .where(eq(projects.userId, user.sub))
        .orderBy(desc(projects.createdAt));

      return reply.send({ projects: userProjects });
    } catch (error) {
      server.log.error(error);
      return reply.status(500).send({ error: "Internal server error" });
    }
  });

  await server.post("/projects", async (request, reply) => {
    try {
      const user = request.user as { sub: string };
      const data = createProjectSchema.parse(request.body);

      const [newProject] = await db
        .insert(projects)
        .values({
          userId: user.sub,
          title: data.title,
          description: data.description,
          techPreferences: data.techPreferences,
          scaleTarget: data.scaleTarget,
          isPublic: data.isPublic,
        })
        .returning();

      return reply.status(201).send({ project: newProject });
    } catch (error) {
      server.log.error(error);
      return reply.status(400).send({ error: "Invalid project data" });
    }
  });

  await server.get("/projects/:id", async (request, reply) => {
    try {
      const user = request.user as { sub: string };
      const { id } = request.params as { id: string };

      const [project] = await db
        .select()
        .from(projects)
        .where(eq(projects.id, id))
        .limit(1);

      if (!project) {
        return reply.status(404).send({ error: "Project not found" });
      }

      if (project.userId !== user.sub && !project.isPublic) {
        return reply.status(403).send({ error: "Forbidden" });
      }

      return reply.send({ project });
    } catch (error) {
      server.log.error(error);
      return reply.status(500).send({ error: "Internal server error" });
    }
  });

  await server.patch("/projects/:id", async (request, reply) => {
    try {
      const user = request.user as { sub: string };
      const { id } = request.params as { id: string };
      const data = updateProjectSchema.parse(request.body);

      const [project] = await db
        .select({ userId: projects.userId })
        .from(projects)
        .where(eq(projects.id, id))
        .limit(1);

      if (!project) {
        return reply.status(404).send({ error: "Project not found" });
      }

      if (project.userId !== user.sub) {
        return reply.status(403).send({ error: "Forbidden" });
      }

      const [updatedProject] = await db
        .update(projects)
        .set({
          ...data,
          updatedAt: new Date(),
        })
        .where(eq(projects.id, id))
        .returning();

      return reply.send({ project: updatedProject });
    } catch (error) {
      server.log.error(error);
      return reply.status(400).send({ error: "Invalid project data" });
    }
  });

  await server.delete("/projects/:id", async (request, reply) => {
    try {
      const user = request.user as { sub: string };
      const { id } = request.params as { id: string };

      const [project] = await db
        .select({ userId: projects.userId })
        .from(projects)
        .where(eq(projects.id, id))
        .limit(1);

      if (!project) {
        return reply.status(404).send({ error: "Project not found" });
      }

      if (project.userId !== user.sub) {
        return reply.status(403).send({ error: "Forbidden" });
      }

      await db.delete(projects).where(eq(projects.id, id));

      return reply.send({ success: true });
    } catch (error) {
      server.log.error(error);
      return reply.status(500).send({ error: "Internal server error" });
    }
  });
}
