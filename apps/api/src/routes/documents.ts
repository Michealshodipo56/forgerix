import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { documentStore } from "../services/documents";

export default async function documentRoutes(server: FastifyInstance) {
  /**
   * Get all documents for a project
   * GET /api/v1/projects/:projectId/documents
   */
  server.get(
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
  server.get(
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
  server.get(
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
}
