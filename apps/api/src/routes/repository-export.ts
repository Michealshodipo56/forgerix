import { and, asc, eq } from "drizzle-orm";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";

import { db } from "../db";
import { documents, projects, repositoryCredentials } from "../db/schema";
import { openRepositoryCredential, repositoryCredentialKey, sealRepositoryCredential } from "../services/repository-credentials";
import {
  buildRepositoryFiles,
  exportToRepository,
  RepositoryProviderError,
  sanitizeRepositoryName,
} from "../services/repository-export";

const providerSchema = z.enum(["github", "gitlab"]);
const requestSchema = z.object({
  provider: providerSchema,
  accessToken: z.string().trim().min(10).max(2048).optional(),
  rememberToken: z.boolean().default(false),
  repositoryName: z.string().trim().min(1).max(100),
  visibility: z.enum(["private", "public"]).default("private"),
});

export default async function repositoryExportRoutes(server: FastifyInstance) {
  const scoped = (userId: string, provider: z.infer<typeof providerSchema>) =>
    and(eq(repositoryCredentials.userId, userId), eq(repositoryCredentials.provider, provider));
  const auth = {
    preValidation: async (request: FastifyRequest, reply: FastifyReply) => {
      void reply.header("Cache-Control", "private, no-store");
      try {
        await request.jwtVerify();
      } catch {
        return reply.code(401).send({ success: false, error: "Unauthorized" });
      }
    },
  };

  server.get("/repository-credentials/:provider", auth, async (request, reply) => {
    const provider = providerSchema.safeParse((request.params as { provider: string }).provider);
    if (!provider.success) return reply.code(400).send({ error: "Choose GitHub or GitLab." });
    const { sub } = request.user as { sub: string };
    const available = Boolean(repositoryCredentialKey());
    if (!available) return { success: true, data: { available, saved: false } };
    const [row] = await db.select({ provider: repositoryCredentials.provider })
      .from(repositoryCredentials).where(scoped(sub, provider.data)).limit(1);
    return { success: true, data: { available, saved: Boolean(row) } };
  });

  server.delete("/repository-credentials", auth, async (request) => {
    const { sub } = request.user as { sub: string };
    await db.delete(repositoryCredentials).where(eq(repositoryCredentials.userId, sub));
    return { success: true };
  });

  server.delete("/repository-credentials/:provider", auth, async (request, reply) => {
    const provider = providerSchema.safeParse((request.params as { provider: string }).provider);
    if (!provider.success) return reply.code(400).send({ error: "Choose GitHub or GitLab." });
    const { sub } = request.user as { sub: string };
    await db.delete(repositoryCredentials).where(scoped(sub, provider.data));
    return { success: true };
  });

  server.post("/projects/:projectId/export/repository", auth, async (request, reply) => {
    try {
      const user = request.user as { sub: string };
      const { projectId } = request.params as { projectId: string };
      const input = requestSchema.parse(request.body);
      const [project] = await db.select().from(projects).where(and(eq(projects.id, projectId), eq(projects.userId, user.sub))).limit(1);
      if (!project) return reply.status(404).send({ success: false, error: "Project not found" });

      const key = repositoryCredentialKey();
      if (input.rememberToken && !key) {
        return reply.code(503).send({ success: false, error: "Token storage is not configured. Disable saving to export once." });
      }
      let accessToken = input.accessToken;
      if (!accessToken && key) {
        const [row] = await db.select({ ciphertext: repositoryCredentials.ciphertext })
          .from(repositoryCredentials).where(scoped(user.sub, input.provider)).limit(1);
        if (row) {
          try {
            accessToken = openRepositoryCredential(key, user.sub, input.provider, row.ciphertext);
          } catch {
            return reply.code(409).send({ success: false, error: "The saved token is unavailable. Enter a replacement token." });
          }
        }
      }
      if (!accessToken) return reply.code(400).send({ success: false, error: "Enter an access token for the first export." });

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
        accessToken,
        repositoryName,
        description: project.description,
        visibility: input.visibility,
        files,
      });
      let credentialSaved: boolean | undefined;
      if (key && input.rememberToken && input.accessToken) {
        try {
          const ciphertext = sealRepositoryCredential(key, user.sub, input.provider, input.accessToken);
          await db.insert(repositoryCredentials).values({ userId: user.sub, provider: input.provider, ciphertext })
            .onConflictDoUpdate({
              target: [repositoryCredentials.userId, repositoryCredentials.provider],
              set: { ciphertext, updatedAt: new Date() },
            });
          credentialSaved = true;
        } catch {
          // A repository already exists. Don't tell the user to repeat its creation.
          server.log.error("Repository export succeeded but credential could not be saved");
          credentialSaved = false;
        }
      }
      return reply.status(201).send({ success: true, data: { ...result, credentialSaved } });
    } catch (error) {
      if (error instanceof z.ZodError) return reply.status(400).send({ success: false, error: "Enter a valid repository name and access token." });
      if (error instanceof RepositoryProviderError) {
        return reply.status(error.statusCode >= 400 && error.statusCode < 500 ? error.statusCode : 502).send({
          success: false,
          error: error.message,
          repositoryUrl: error.repositoryUrl,
        });
      }
      server.log.error("Repository export failed");
      return reply.status(500).send({ success: false, error: "Repository export failed. Please try again." });
    }
  });
  await Promise.resolve();
}
