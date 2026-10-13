import { and, asc, eq } from "drizzle-orm";
import type { FastifyInstance } from "fastify";
import { z } from "zod";

import { db } from "../db";
import { documents, projects } from "../db/schema";
import {
  buildRepositoryFiles,
  exportToRepository,
  RepositoryProviderError,
  sanitizeRepositoryName,
} from "../services/repository-export";

const requestSchema = z.object({
  provider: z.enum(["github", "gitlab"]),
  accessToken: z.string().trim().min(10).max(2048),
  repositoryName: z.string().trim().min(1).max(100),
  visibility: z.enum(["private", "public"]).default("private"),
});

export default async function repositoryExportRoutes(server: FastifyInstance) {
  server.post("/projects/:projectId/export/repository", {
    preValidation: (request, reply, done) => {
      void request.jwtVerify().then(() => done()).catch(() => {
        void reply.status(401).send({ success: false, error: "Unauthorized" });
      });
    },
  }, async (request, reply) => {
    try {
      const user = request.user as { sub: string };
      const { projectId } = request.params as { projectId: string };
      const input = requestSchema.parse(request.body);
      const [project] = await db.select().from(projects).where(and(eq(projects.id, projectId), eq(projects.userId, user.sub))).limit(1);
      if (!project) return reply.status(404).send({ success: false, error: "Project not found" });

      const activeDocuments = await db.select({
        title: documents.title,
        documentType: documents.documentType,
        content: documents.content,
        version: documents.version,
      }).from(documents).where(and(eq(documents.projectId, projectId), eq(documents.isActive, true))).orderBy(asc(documents.createdAt));

      const repositoryName = sanitizeRepositoryName(input.repositoryName);
      const files = buildRepositoryFiles(project, activeDocuments);
      const result = await exportToRepository({
        provider: input.provider,
        accessToken: input.accessToken,
        repositoryName,
        description: project.description,
        visibility: input.visibility,
        files,
      });
      return reply.status(201).send({ success: true, data: result });
    } catch (error) {
      if (error instanceof z.ZodError) return reply.status(400).send({ success: false, error: "Enter a valid repository name and access token." });
      if (error instanceof RepositoryProviderError) {
        return reply.status(error.statusCode >= 400 && error.statusCode < 500 ? error.statusCode : 502).send({
          success: false,
          error: error.message,
          repositoryUrl: error.repositoryUrl,
        });
      }
      server.log.error({ err: error }, "Repository export failed");
      return reply.status(500).send({ success: false, error: "Repository export failed. Please try again." });
    }
  });
  await Promise.resolve();
}
