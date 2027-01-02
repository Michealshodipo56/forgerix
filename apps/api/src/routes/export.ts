import fs from "fs/promises";
import { createReadStream } from "node:fs";

import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";

import { exportService } from "../services/export";
import type { ExportOptions } from "../services/export/types";

const exportRequestSchema = z.object({
  format: z.enum(["markdown", "pdf", "json", "zip"]),
  includeDocuments: z.array(z.string()).optional(),
  includeMeta: z.boolean().optional().default(true),
  theme: z.enum(["light", "dark"]).optional().default("light"),
  paperSize: z.enum(["A4", "Letter"]).optional().default("A4"),
  margins: z.object({
    top: z.string().optional(),
    bottom: z.string().optional(),
    left: z.string().optional(),
    right: z.string().optional(),
  }).optional(),
});

export default async function exportRoutes(server: FastifyInstance) {
  // Authentication hook for all export routes
  server.addHook("preValidation", async (request, reply) => {
    void reply.header("Cache-Control", "private, no-store");
    try {
      await request.jwtVerify();
    } catch (_err) {
      void reply.status(401).send({ error: "Unauthorized" });
    }
  });

  /**
   * Create export job
   * POST /api/v1/projects/:projectId/export
   */
  await server.post(
    "/projects/:projectId/export",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const { projectId } = request.params as { projectId: string };
        const options = exportRequestSchema.parse(request.body) as ExportOptions;

        const result = await exportService.exportProject(projectId, user.sub, options);

        if (!result.success) {
          return reply.code(400).send({
            success: false,
            error: result.error,
          });
        }

        return reply.send({
          success: true,
          data: {
            jobId: result.jobId,
            message: "Export job created successfully",
          },
        });
      } catch (error) {
        server.log.error(error);
        if (error instanceof z.ZodError) {
          return reply.code(400).send({
            success: false,
            error: "Invalid export options",
            details: error.errors,
          });
        }
        return reply.code(500).send({
          success: false,
          error: error instanceof Error ? error.message : "Internal server error",
        });
      }
    }
  );

  /**
   * Get export job status
   * GET /api/v1/exports/:jobId
   */
  await server.get(
    "/exports/:jobId",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const { jobId } = request.params as { jobId: string };

        const status = await exportService.getExportStatus(jobId, user.sub);

        return reply.send({
          success: true,
          data: status,
        });
      } catch (error) {
        server.log.error(error);
        return reply.code(404).send({
          success: false,
          error: error instanceof Error ? error.message : "Export job not found",
        });
      }
    }
  );

  /**
   * Download exported file
   * GET /api/v1/exports/:jobId/download
   */
  await server.get(
    "/exports/:jobId/download",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const { jobId } = request.params as { jobId: string };

        const { filePath, filename } = await exportService.downloadExport(jobId, user.sub);

        // Check if file exists
        await fs.access(filePath);

        // Set appropriate headers
        reply.header("Content-Disposition", `attachment; filename="${filename}"`);
        
        // Set content type based on file extension
        const ext = filename.split('.').pop()?.toLowerCase();
        switch (ext) {
          case 'pdf':
            reply.type("application/pdf");
            break;
          case 'json':
            reply.type("application/json");
            break;
          case 'md':
            reply.type("text/markdown");
            break;
          case 'zip':
            reply.type("application/zip");
            break;
          default:
            reply.type("application/octet-stream");
        }

        // Stream file
        const fileStream = await fs.readFile(filePath);
        return reply.send(fileStream);

      } catch (error) {
        server.log.error(error);
        return reply.code(404).send({
          success: false,
          error: error instanceof Error ? error.message : "File not found",
        });
      }
    }
  );

  /**
   * Get user's export history
   * GET /api/v1/exports
   */
  await server.get(
    "/exports",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const { page = 1, limit = 20 } = request.query as { page?: number; limit?: number };

        // This would need to be implemented in the export service
        // For now, return a simple response
        return reply.send({
          success: true,
          data: {
            exports: [],
            pagination: {
              page,
              limit,
              total: 0,
              totalPages: 0,
            },
          },
        });
      } catch (error) {
        server.log.error(error);
        return reply.code(500).send({
          success: false,
          error: "Internal server error",
        });
      }
    }
  );
}