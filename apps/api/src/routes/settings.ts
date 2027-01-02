import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";

import { settingsService } from "../services/settings";
import type { 
  UserSettings, AIProviderConfig,
  CreateAIProviderRequest, 
  UpdateAIProviderRequest,
  UpdateModelPreferenceRequest 
} from "../services/settings/types";

const updateSettingsSchema = z.object({
  theme: z.enum(["light", "dark", "system"]).optional(),
  language: z.string().optional(),
  timezone: z.string().optional(),
  dateFormat: z.string().optional(),
  timeFormat: z.enum(["12h", "24h"]).optional(),
  notifications: z.object({
    email: z.boolean().optional(),
    push: z.boolean().optional(),
    generationComplete: z.boolean().optional(),
    weeklyReport: z.boolean().optional(),
    newFeatures: z.boolean().optional(),
    marketing: z.boolean().optional(),
  }).optional(),
  privacy: z.object({
    profilePublic: z.boolean().optional(),
    shareUsageData: z.boolean().optional(),
    allowAnalytics: z.boolean().optional(),
  }).optional(),
  preferences: z.object({
    autoSave: z.boolean().optional(),
    defaultProjectVisibility: z.enum(["public", "private"]).optional(),
    compactMode: z.boolean().optional(),
    showTutorials: z.boolean().optional(),
    defaultAiModel: z.string().max(100).nullable().optional(),
    defaultExportFormat: z.enum(["markdown", "pdf", "json", "zip"]).optional(),
  }).optional(),
});

const createAIProviderSchema = z.object({
  providerId: z.string().min(1),
  providerName: z.string().min(1),
  apiKey: z.string().optional(),
  baseUrl: z.string().url().optional(),
  isEnabled: z.boolean().optional(),
  isDefault: z.boolean().optional(),
  configuration: z.record(z.string(), z.any()).optional(),
  rateLimits: z.record(z.string(), z.any()).optional(),
});

const updateAIProviderSchema = z.object({
  providerName: z.string().min(1).optional(),
  apiKey: z.string().optional(),
  baseUrl: z.string().url().optional(),
  isEnabled: z.boolean().optional(),
  isDefault: z.boolean().optional(),
  configuration: z.record(z.string(), z.any()).optional(),
  rateLimits: z.record(z.string(), z.any()).optional(),
});

const updateModelPreferenceSchema = z.object({
  modelId: z.string().optional(),
  providerId: z.string().optional(),
  temperature: z.number().min(0).max(2).optional(),
  maxTokens: z.number().min(1).max(100000).optional(),
  customInstructions: z.string().optional(),
  retryAttempts: z.number().min(1).max(10).optional(),
  timeout: z.number().min(30).max(600).optional(),
  isActive: z.boolean().optional(),
});

/** Public provider metadata must never contain raw saved credentials. */
export function publicAIProvider({ apiKey, hasKey, ...provider }: AIProviderConfig) {
  return { ...provider, hasKey: hasKey ?? Boolean(apiKey) };
}

function databaseErrorCode(error: unknown): string | undefined {
  const e = error as { code?: unknown; cause?: { code?: unknown } } | undefined;
  const code = e?.code ?? e?.cause?.code;
  return typeof code === "string" && /^[A-Z0-9_]{1,32}$/.test(code) ? code : undefined;
}

export default async function settingsRoutes(server: FastifyInstance) {
  // Authentication hook for all settings routes
  server.addHook("preValidation", async (request, reply) => {
    void reply.header("Cache-Control", "private, no-store");
    try {
      await request.jwtVerify();
    } catch (_err) {
      void reply.status(401).send({ error: "Unauthorized" });
    }
  });

  /**
   * Get user settings
   * GET /api/v1/settings
   */
  await server.get(
    "/settings",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const settings = await settingsService.getUserSettings(user.sub);

        return reply.send({
          success: true,
          data: settings,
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
   * Update user settings
   * PATCH /api/v1/settings
   */
  await server.patch(
    "/settings",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const updates = updateSettingsSchema.parse(request.body);

        const settings = await settingsService.updateUserSettings(user.sub, updates as Partial<UserSettings>);

        return reply.send({
          success: true,
          data: settings,
          message: "Settings updated successfully",
        });
      } catch (error) {
        server.log.error(error);
        if (error instanceof z.ZodError) {
          return reply.code(400).send({
            success: false,
            error: "Invalid settings data",
            details: error.issues,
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
   * Reset user settings to defaults
   * POST /api/v1/settings/reset
   */
  await server.post(
    "/settings/reset",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        await settingsService.resetUserSettings(user.sub);

        return reply.send({
          success: true,
          message: "Settings reset to defaults",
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
   * Export user settings
   * GET /api/v1/settings/export
   */
  await server.get(
    "/settings/export",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const exportData = await settingsService.exportUserSettings(user.sub);

        // Set headers for file download
        reply.header("Content-Disposition", `attachment; filename="promptforge-settings-${new Date().toISOString().split('T')[0]}.json"`);
        reply.type("application/json");

        return reply.send(exportData);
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
   * Import user settings
   * POST /api/v1/settings/import
   */
  await server.post(
    "/settings/import",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const importData = request.body as any; // Should validate this properly

        await settingsService.importUserSettings(user.sub, importData);

        return reply.send({
          success: true,
          message: "Settings imported successfully",
        });
      } catch (error) {
        server.log.error(error);
        return reply.code(400).send({
          success: false,
          error: error instanceof Error ? error.message : "Import failed",
        });
      }
    }
  );

  // AI Provider Management

  /**
   * Get user AI providers
   * GET /api/v1/settings/ai-providers
   */
  await server.get(
    "/settings/ai-providers",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const providers = await settingsService.getUserAIProviders(user.sub, false);

        return reply.send({
          success: true,
          data: providers.map(publicAIProvider),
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
   * Create AI provider
   * POST /api/v1/settings/ai-providers
   */
  await server.post(
    "/settings/ai-providers",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const providerData = createAIProviderSchema.parse(request.body);

        const provider = await settingsService.createAIProvider(user.sub, providerData as CreateAIProviderRequest);

        return reply.code(201).send({
          success: true,
          data: publicAIProvider(provider),
          message: "AI provider created successfully",
        });
      } catch (error) {
        server.log.warn({ code: databaseErrorCode(error) }, "Provider settings write failed");
        if (error instanceof z.ZodError) {
          return reply.code(400).send({
            success: false,
            error: "Invalid provider data",
            details: error.issues,
          });
        }
        return reply.code(400).send({
          success: false,
          error: databaseErrorCode(error) === "23505"
            ? "This provider already exists. Update the existing key instead."
            : "Could not save AI provider settings.",
        });
      }
    }
  );

  /**
   * Update AI provider
   * PATCH /api/v1/settings/ai-providers/:providerId
   */
  await server.patch(
    "/settings/ai-providers/:providerId",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const { providerId } = request.params as { providerId: string };
        const updates = updateAIProviderSchema.parse(request.body);

        const provider = await settingsService.updateAIProvider(user.sub, providerId, updates);

        return reply.send({
          success: true,
          data: publicAIProvider(provider),
          message: "AI provider updated successfully",
        });
      } catch (error) {
        server.log.warn({ code: databaseErrorCode(error) }, "Provider settings write failed");
        if (error instanceof z.ZodError) {
          return reply.code(400).send({
            success: false,
            error: "Invalid provider data",
            details: error.issues,
          });
        }
        return reply.code(400).send({
          success: false,
          error: error instanceof Error && error.message === "AI provider not found or access denied"
            ? "AI provider not found." : "Could not update AI provider settings.",
        });
      }
    }
  );

  /**
   * Delete AI provider
   * DELETE /api/v1/settings/ai-providers/:providerId
   */
  await server.delete(
    "/settings/ai-providers/:providerId",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const { providerId } = request.params as { providerId: string };

        await settingsService.deleteAIProvider(user.sub, providerId);

        return reply.send({
          success: true,
          message: "AI provider deleted successfully",
        });
      } catch (error) {
        server.log.error(error);
        return reply.code(400).send({
          success: false,
          error: error instanceof Error ? error.message : "Failed to delete provider",
        });
      }
    }
  );

  /**
   * Test AI provider connection
   * POST /api/v1/settings/ai-providers/:providerId/test
   */
  await server.post(
    "/settings/ai-providers/:providerId/test",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const { providerId } = request.params as { providerId: string };

        const result = await settingsService.testAIProvider(user.sub, providerId);

        return reply.send({
          success: true,
          data: result,
        });
      } catch (error) {
        server.log.error(error);
        return reply.code(400).send({
          success: false,
          error: error instanceof Error ? error.message : "Test failed",
        });
      }
    }
  );

  // Model Preferences

  /**
   * Get model preferences
   * GET /api/v1/settings/model-preferences
   */
  await server.get(
    "/settings/model-preferences",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const preferences = await settingsService.getUserModelPreferences(user.sub);

        return reply.send({
          success: true,
          data: preferences,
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
   * Update model preference for agent type
   * PATCH /api/v1/settings/model-preferences/:agentType
   */
  await server.patch(
    "/settings/model-preferences/:agentType",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const { agentType } = request.params as { agentType: string };
        const updates = updateModelPreferenceSchema.parse(request.body);

        const preference = await settingsService.updateModelPreference(
          user.sub, 
          agentType, 
          updates
        );

        return reply.send({
          success: true,
          data: preference,
          message: "Model preference updated successfully",
        });
      } catch (error) {
        server.log.error(error);
        if (error instanceof z.ZodError) {
          return reply.code(400).send({
            success: false,
            error: "Invalid preference data",
            details: error.issues,
          });
        }
        return reply.code(400).send({
          success: false,
          error: error instanceof Error ? error.message : "Failed to update preference",
        });
      }
    }
  );

  /**
   * Reset model preferences
   * POST /api/v1/settings/model-preferences/reset
   */
  await server.post(
    "/settings/model-preferences/reset",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        await settingsService.resetModelPreferences(user.sub);

        return reply.send({
          success: true,
          message: "Model preferences reset to defaults",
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
