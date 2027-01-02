import { eq } from "drizzle-orm";
import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";

import { db } from "../db";
import { projects } from "../db/schema";
import { documentStore } from "../services/documents";

class ForbiddenError extends Error {}

async function assertProjectOwnership(projectId: string, userId: string): Promise<void> {
  const [project] = await db
    .select({ userId: projects.userId })
    .from(projects)
    .where(eq(projects.id, projectId))
    .limit(1);
  if (!project || project.userId !== userId) {
    throw new ForbiddenError();
  }
}

export default async function documentRoutes(server: FastifyInstance) {
  // Every route here reads or writes generated document content that
  // belongs to a specific project — require the caller to be signed in and
  // to own that project before touching it.
  server.addHook("preValidation", async (request, reply) => {
    void reply.header("Cache-Control", "private, no-store");
    try {
      await request.jwtVerify();
    } catch (_err) {
      void reply.status(401).send({ error: "Unauthorized" });
    }
  });

  /**
   * Get all documents for a project
   * GET /api/v1/projects/:projectId/documents
   */
  await server.get(
    "/projects/:projectId/documents",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const { projectId } = request.params as { projectId: string };
        await assertProjectOwnership(projectId, user.sub);

        const docs = await documentStore.getDocumentsForProject(projectId);

        return reply.send({
          success: true,
          data: docs,
        });
      } catch (error) {
        if (error instanceof ForbiddenError) {
          return reply.code(403).send({ success: false, error: "Forbidden" });
        }
        server.log.error(error);
        return reply.code(500).send({
          success: false,
          error: error instanceof Error ? error.message : "Internal server error",
        });
      }
    }
  );

  /**
   * Get a specific document
   * GET /api/v1/documents/:documentId
   */
  await server.get(
    "/documents/:documentId",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const { documentId } = request.params as { documentId: string };

        const document = await documentStore.getDocument(documentId);

        if (!document) {
          return reply.code(404).send({
            success: false,
            error: "Document not found",
          });
        }

        await assertProjectOwnership(document.projectId, user.sub);

        return reply.send({
          success: true,
          data: document,
        });
      } catch (error) {
        if (error instanceof ForbiddenError) {
          return reply.code(403).send({ success: false, error: "Forbidden" });
        }
        server.log.error(error);
        return reply.code(500).send({
          success: false,
          error: error instanceof Error ? error.message : "Internal server error",
        });
      }
    }
  );

  /**
   * Get latest document of a specific type for a project
   * GET /api/v1/projects/:projectId/documents/:documentType/latest
   */
  await server.get(
    "/projects/:projectId/documents/:documentType/latest",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const { projectId, documentType } = request.params as {
          projectId: string;
          documentType: string;
        };
        await assertProjectOwnership(projectId, user.sub);

        const document = await documentStore.getLatestDocument(projectId, documentType);

        if (!document) {
          return reply.code(404).send({
            success: false,
            error: "Document not found",
          });
        }

        return reply.send({
          success: true,
          data: document,
        });
      } catch (error) {
        if (error instanceof ForbiddenError) {
          return reply.code(403).send({ success: false, error: "Forbidden" });
        }
        server.log.error(error);
        return reply.code(500).send({
          success: false,
          error: error instanceof Error ? error.message : "Internal server error",
        });
      }
    }
  );

  /**
   * Update a document's content (user edit)
   * PATCH /api/v1/documents/:documentId
   */
  await server.patch(
    "/documents/:documentId",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const { documentId } = request.params as { documentId: string };
        const { content, title } = request.body as { content?: string; title?: string };

        if (content === undefined && title === undefined) {
          return reply.code(400).send({
            success: false,
            error: "At least one of 'content' or 'title' is required",
          });
        }

        // Verify document exists
        const existing = await documentStore.getDocument(documentId);
        if (!existing) {
          return reply.code(404).send({
            success: false,
            error: "Document not found",
          });
        }

        await assertProjectOwnership(existing.projectId, user.sub);

        const updated = await documentStore.updateDocument(
          documentId,
          content ?? existing.content,
          title
        );

        return reply.send({
          success: true,
          data: updated,
        });
      } catch (error) {
        if (error instanceof ForbiddenError) {
          return reply.code(403).send({ success: false, error: "Forbidden" });
        }
        server.log.error(error);
        return reply.code(500).send({
          success: false,
          error: error instanceof Error ? error.message : "Internal server error",
        });
      }
    }
  );

  /**
   * Get version history for a document type
   * GET /api/v1/projects/:projectId/documents/:documentType/history
   */
  await server.get(
    "/projects/:projectId/documents/:documentType/history",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const { projectId, documentType } = request.params as {
          projectId: string;
          documentType: string;
        };
        await assertProjectOwnership(projectId, user.sub);

        const { title } = request.query as { title?: string };
        const history = await documentStore.getVersionHistory(projectId, documentType, title);

        return reply.send({
          success: true,
          data: history,
        });
      } catch (error) {
        if (error instanceof ForbiddenError) {
          return reply.code(403).send({ success: false, error: "Forbidden" });
        }
        server.log.error(error);
        return reply.code(500).send({
          success: false,
          error: error instanceof Error ? error.message : "Internal server error",
        });
      }
    }
  );

  /**
   * Restore a specific document version
   * POST /api/v1/documents/:documentId/restore
   */
  await server.post(
    "/documents/:documentId/restore",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const { documentId } = request.params as { documentId: string };

        const existing = await documentStore.getDocument(documentId);
        if (!existing) {
          return reply.code(404).send({ success: false, error: "Document not found" });
        }

        await assertProjectOwnership(existing.projectId, user.sub);

        const restored = await documentStore.restoreVersion(
          documentId,
          existing.projectId,
          existing.documentType, existing.title
        );

        return reply.send({ success: true, data: restored });
      } catch (error) {
        if (error instanceof ForbiddenError) {
          return reply.code(403).send({ success: false, error: "Forbidden" });
        }
        server.log.error(error);
        return reply.code(500).send({
          success: false,
          error: error instanceof Error ? error.message : "Internal server error",
        });
      }
    }
  );
}
