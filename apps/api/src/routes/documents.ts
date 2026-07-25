import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";

import { documentStore } from "../services/documents";

export default async function documentRoutes(server: FastifyInstance) {
  /**
   * Get all documents for a project
   * GET /api/v1/projects/:projectId/documents
   */
  await server.get(
    "/projects/:projectId/documents",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const { projectId } = request.params as { projectId: string };

        const docs = await documentStore.getDocumentsForProject(projectId);

        return reply.send({
          success: true,
          data: docs,
        });
      } catch (error) {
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
        const { documentId } = request.params as { documentId: string };

        const document = await documentStore.getDocument(documentId);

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
        const { projectId, documentType } = request.params as {
          projectId: string;
          documentType: string;
        };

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
        const { projectId, documentType } = request.params as {
          projectId: string;
          documentType: string;
        };

        const history = await documentStore.getVersionHistory(projectId, documentType);

        return reply.send({
          success: true,
          data: history,
        });
      } catch (error) {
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
        const { documentId } = request.params as { documentId: string };

        const existing = await documentStore.getDocument(documentId);
        if (!existing) {
          return reply.code(404).send({ success: false, error: "Document not found" });
        }

        const restored = await documentStore.restoreVersion(
          documentId,
          existing.projectId,
          existing.documentType
        );

        return reply.send({ success: true, data: restored });
      } catch (error) {
        server.log.error(error);
        return reply.code(500).send({
          success: false,
          error: error instanceof Error ? error.message : "Internal server error",
        });
      }
    }
  );
}
