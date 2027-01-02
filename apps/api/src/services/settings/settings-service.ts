import { eq, and, sql } from "drizzle-orm";

import { db } from "../../db";
import {
  userSettings,
  userAIProviders,
  userModelPreferences
} from "../../db/schema";

import { openConfiguredProviderKey, providerWriteKey, sealProviderKey } from "./provider-key-encryption";

import type { 
  UserSettings, 
  AIProviderConfig, 
  ModelPreference,
  CreateAIProviderRequest,
  UpdateAIProviderRequest,
  UpdateModelPreferenceRequest,
  SettingsExportData
} from "./types";

export class SettingsService {
  /**
   * Get user settings, creating defaults if not exists
   */
  async getUserSettings(userId: string): Promise<UserSettings> {
    let [settings] = await db
      .select()
      .from(userSettings)
      .where(eq(userSettings.userId, userId))
      .limit(1);

    if (!settings) {
      // Older databases were created by drizzle/0004 before user_id was made
      // unique in the schema. Do not use ON CONFLICT here: PostgreSQL rejects it
      // when that legacy constraint is absent, which made the settings page fail
      // for otherwise valid users. The preceding lookup keeps this idempotent for
      // the normal request path; the schema-level unique constraint still protects
      // databases created from the current schema.
      [settings] = await db
        .insert(userSettings)
        .values({ userId })
        .returning();
    }

    return {
      theme: settings.theme as "light" | "dark" | "system",
      language: settings.language,
      timezone: settings.timezone,
      dateFormat: settings.dateFormat,
      timeFormat: settings.timeFormat as "12h" | "24h",
      notifications: settings.notifications as UserSettings["notifications"],
      privacy: settings.privacy as UserSettings["privacy"],
      preferences: settings.preferences as UserSettings["preferences"],
    };
  }

  /**
   * Update user settings
   */
  async updateUserSettings(
    userId: string,
    updates: Partial<UserSettings>
  ): Promise<UserSettings> {
    await this.getUserSettings(userId);
    const merged: Parameters<ReturnType<typeof db.update<typeof userSettings>>["set"]>[0] = { ...updates };
    if (updates.preferences) {
      merged.preferences = sql`coalesce(${userSettings.preferences}, '{}'::jsonb) || ${JSON.stringify(updates.preferences)}::jsonb`;
    }
    if (updates.notifications) {
      merged.notifications = sql`coalesce(${userSettings.notifications}, '{}'::jsonb) || ${JSON.stringify(updates.notifications)}::jsonb`;
    }
    if (updates.privacy) {
      merged.privacy = sql`coalesce(${userSettings.privacy}, '{}'::jsonb) || ${JSON.stringify(updates.privacy)}::jsonb`;
    }

    const [updated] = await db
      .update(userSettings)
      .set({
        ...merged,
        updatedAt: new Date(),
      })
      .where(eq(userSettings.userId, userId))
      .returning();

    return {
      theme: updated.theme as "light" | "dark" | "system",
      language: updated.language,
      timezone: updated.timezone,
      dateFormat: updated.dateFormat,
      timeFormat: updated.timeFormat as "12h" | "24h",
      notifications: updated.notifications as UserSettings["notifications"],
      privacy: updated.privacy as UserSettings["privacy"],
      preferences: updated.preferences as UserSettings["preferences"],
    };
  }

  /**
   * Get user AI providers
   */
  async getUserAIProviders(userId: string, includeSecrets = false): Promise<AIProviderConfig[]> {
    const providers = await db
      // Select only fields used by the API. Some existing installations predate
      // connection_status/last_tested_at; selecting the whole current schema
      // made every saved key unreadable on those databases.
      .select({
        id: userAIProviders.id,
        providerId: userAIProviders.providerId,
        providerName: userAIProviders.providerName,
        apiKey: userAIProviders.apiKey,
        baseUrl: userAIProviders.baseUrl,
        isEnabled: userAIProviders.isEnabled,
        isDefault: userAIProviders.isDefault,
        configuration: userAIProviders.configuration,
        rateLimits: userAIProviders.rateLimits,
        createdAt: userAIProviders.createdAt,
        updatedAt: userAIProviders.updatedAt,
      })
      .from(userAIProviders)
      .where(eq(userAIProviders.userId, userId));

    return providers.map(provider => ({
      id: provider.id,
      providerId: provider.providerId,
      providerName: provider.providerName,
      hasKey: Boolean(provider.apiKey),
      apiKey: includeSecrets && provider.apiKey ? openConfiguredProviderKey(userId, provider.providerId, provider.apiKey) : undefined,
      baseUrl: provider.baseUrl || undefined,
      isEnabled: provider.isEnabled,
      isDefault: provider.isDefault,
      configuration: provider.configuration as Record<string, any>,
      rateLimits: provider.rateLimits as Record<string, any>,
      createdAt: new Date(provider.createdAt).toISOString(),
      updatedAt: new Date(provider.updatedAt).toISOString(),
    }));
  }

  /**
   * Create AI provider configuration
   */
  async createAIProvider(
    userId: string, 
    request: CreateAIProviderRequest
  ): Promise<AIProviderConfig> {
    return db.transaction(async tx => {
      // If this is set as default, remove default from others
      if (request.isDefault) {
        await tx
          .update(userAIProviders)
          .set({ isDefault: false })
          .where(eq(userAIProviders.userId, userId));
      }

      // Use the stable column set shared by both the original and current
      // schema. Drizzle's full-table insert also emitted defaults for newer
      // connection_status/last_tested_at columns, breaking older databases.
      const rows = (await tx.execute(sql`
        insert into user_ai_providers (
          user_id, provider_id, provider_name, api_key, base_url,
          is_enabled, is_default, configuration, rate_limits
        ) values (
          ${userId}, ${request.providerId}, ${request.providerName},
          ${request.apiKey ? sealProviderKey(providerWriteKey(), userId, request.providerId, request.apiKey) : null},
          ${request.baseUrl || null}, ${request.isEnabled ?? false},
          ${request.isDefault ?? false}, ${JSON.stringify(request.configuration || {})}::jsonb,
          ${JSON.stringify(request.rateLimits || {})}::jsonb
        )
        returning id, provider_id, provider_name, base_url, is_enabled, is_default,
                  configuration, rate_limits, created_at, updated_at
      `)) as unknown as Array<{
        id: string;
        provider_id: string;
        provider_name: string;
        base_url: string | null;
        is_enabled: boolean;
        is_default: boolean;
        configuration: Record<string, any>;
        rate_limits: Record<string, any>;
        created_at: Date | string;
        updated_at: Date | string;
      }>;
      const provider = rows[0];

      return {
        id: provider.id,
        providerId: provider.provider_id,
        providerName: provider.provider_name,
        hasKey: Boolean(request.apiKey),
        baseUrl: provider.base_url || undefined,
        isEnabled: provider.is_enabled,
        isDefault: provider.is_default,
        configuration: provider.configuration as Record<string, any>,
        rateLimits: provider.rate_limits as Record<string, any>,
        createdAt: new Date(provider.created_at).toISOString(),
        updatedAt: new Date(provider.updated_at).toISOString(),
      };
    });
  }

  /**
   * Update AI provider configuration
   */
  async updateAIProvider(
    userId: string, 
    providerId: string, 
    updates: UpdateAIProviderRequest
  ): Promise<AIProviderConfig> {
    return db.transaction(async tx => {
      // Verify ownership
      const [existing] = await tx
        .select({ id: userAIProviders.id, providerId: userAIProviders.providerId, apiKey: userAIProviders.apiKey })
        .from(userAIProviders)
        .where(and(
          eq(userAIProviders.userId, userId),
          eq(userAIProviders.id, providerId)
        ))
        .limit(1);

      if (!existing) {
        throw new Error("AI provider not found or access denied");
      }

      // If this is set as default, clear the flag on every other row first.
      if (updates.isDefault) {
        await tx
          .update(userAIProviders)
          .set({ isDefault: false })
          .where(eq(userAIProviders.userId, userId));
      }

      const updateData: any = {
        ...updates,
        updatedAt: new Date(),
      };

      // Encrypt API key if provided
      if (updates.apiKey !== undefined) {
        updateData.apiKey = updates.apiKey ? sealProviderKey(providerWriteKey(existing.apiKey), userId, existing.providerId, updates.apiKey) : null;
      }

      const [updated] = await tx
        .update(userAIProviders)
        .set(updateData)
        .where(and(
          eq(userAIProviders.userId, userId),
          eq(userAIProviders.id, providerId)
        ))
        .returning({
          id: userAIProviders.id,
          providerId: userAIProviders.providerId,
          providerName: userAIProviders.providerName,
          apiKey: userAIProviders.apiKey,
          baseUrl: userAIProviders.baseUrl,
          isEnabled: userAIProviders.isEnabled,
          isDefault: userAIProviders.isDefault,
          configuration: userAIProviders.configuration,
          rateLimits: userAIProviders.rateLimits,
          createdAt: userAIProviders.createdAt,
          updatedAt: userAIProviders.updatedAt,
        });

      return {
        id: updated.id,
        providerId: updated.providerId,
        providerName: updated.providerName,
        hasKey: Boolean(updated.apiKey),
        baseUrl: updated.baseUrl || undefined,
        isEnabled: updated.isEnabled,
        isDefault: updated.isDefault,
        configuration: updated.configuration as Record<string, any>,
        rateLimits: updated.rateLimits as Record<string, any>,
        createdAt: new Date(updated.createdAt).toISOString(),
        updatedAt: new Date(updated.updatedAt).toISOString(),
      };
    });
  }

  /**
   * Delete AI provider configuration
   */
  async deleteAIProvider(userId: string, providerId: string): Promise<void> {
    // Verify ownership and delete
    const result = await db
      .delete(userAIProviders)
      .where(and(
        eq(userAIProviders.userId, userId),
        eq(userAIProviders.id, providerId)
      ))
      .returning({ id: userAIProviders.id });

    if (result.length === 0) {
      throw new Error("AI provider not found or access denied");
    }
  }

  /**
   * Test AI provider connection
   */
  async testAIProvider(userId: string, providerId: string): Promise<{
    success: boolean;
    error?: string;
    details?: Record<string, any>;
  }> {
    const [provider] = await db
      .select()
      .from(userAIProviders)
      .where(and(
        eq(userAIProviders.userId, userId),
        eq(userAIProviders.id, providerId)
      ))
      .limit(1);

    if (!provider) {
      throw new Error("AI provider not found");
    }

    if (!provider.apiKey) {
      return {
        success: false,
        error: "API key not configured",
      };
    }

    try {
      const { isSupportedProvider } = await import("../ai/provider-config");
      if (!isSupportedProvider(provider.providerId)) {
        return { success: false, error: "Unsupported AI provider." };
      }
      const { listModels } = await import("../ai/unified-catalog");
      const result = await listModels(openConfiguredProviderKey(userId, provider.providerId, provider.apiKey), provider.providerId);
      if (result.validation !== "valid" || !result.models.length) {
        return { success: false, error: result.message || "Provider returned no usable models." };
      }
      return {
        success: true,
        details: {
          provider: provider.providerName,
          status: "connected",
          modelsAvailable: result.models.map(model => model.id),
        },
      };
    } catch {
      return { success: false, error: "Could not verify the provider connection." };
    }
  }

  /**
   * Get user model preferences
   */
  async getUserModelPreferences(userId: string): Promise<ModelPreference[]> {
    const preferences = await db
      .select()
      .from(userModelPreferences)
      .where(eq(userModelPreferences.userId, userId));

    return preferences.map(pref => ({
      id: pref.id,
      agentType: pref.agentType,
      modelId: pref.modelId || undefined,
      providerId: pref.providerId || undefined,
      temperature: pref.temperature || 0.7,
      maxTokens: pref.maxTokens,
      customInstructions: pref.customInstructions || undefined,
      retryAttempts: pref.retryAttempts,
      timeout: pref.timeout,
      isActive: pref.isActive,
      createdAt: pref.createdAt.toISOString(),
      updatedAt: pref.updatedAt.toISOString(),
    }));
  }

  /**
   * Update model preference for specific agent type
   */
  async updateModelPreference(
    userId: string,
    agentType: string,
    updates: UpdateModelPreferenceRequest
  ): Promise<ModelPreference> {
    // Check if preference exists
    const [existing] = await db
      .select()
      .from(userModelPreferences)
      .where(and(
        eq(userModelPreferences.userId, userId),
        eq(userModelPreferences.agentType, agentType as any)
      ))
      .limit(1);

    let preference;

    if (existing) {
      // Update existing
      [preference] = await db
        .update(userModelPreferences)
        .set({
          ...updates,
          updatedAt: new Date(),
        })
        .where(and(
          eq(userModelPreferences.userId, userId),
          eq(userModelPreferences.agentType, agentType as any)
        ))
        .returning();
    } else {
      // Create new
      [preference] = await db
        .insert(userModelPreferences)
        .values({
          userId,
          agentType: agentType as any,
          ...updates,
        })
        .returning();
    }

    return {
      id: preference.id,
      agentType: preference.agentType,
      modelId: preference.modelId || undefined,
      providerId: preference.providerId || undefined,
      temperature: preference.temperature || 0.7,
      maxTokens: preference.maxTokens,
      customInstructions: preference.customInstructions || undefined,
      retryAttempts: preference.retryAttempts,
      timeout: preference.timeout,
      isActive: preference.isActive,
      createdAt: preference.createdAt.toISOString(),
      updatedAt: preference.updatedAt.toISOString(),
    };
  }

  /**
   * Reset model preferences to defaults
   */
  async resetModelPreferences(userId: string): Promise<void> {
    await db
      .delete(userModelPreferences)
      .where(eq(userModelPreferences.userId, userId));
  }

  /**
   * Export user settings data
   */
  async exportUserSettings(userId: string): Promise<SettingsExportData> {
    const settings = await this.getUserSettings(userId);
    const aiProviders = await this.getUserAIProviders(userId, false);
    const modelPreferences = await this.getUserModelPreferences(userId);

    // Remove API keys from export for security
    const sanitizedProviders = aiProviders.map(({ apiKey, ...provider }) => provider);

    return {
      settings,
      aiProviders: sanitizedProviders,
      modelPreferences,
      exportedAt: new Date().toISOString(),
      version: "1.0.0",
    };
  }

  /**
   * Import user settings data
   */
  async importUserSettings(
    userId: string, 
    data: Partial<SettingsExportData>
  ): Promise<void> {
    try {
      // Import settings
      if (data.settings) {
        await this.updateUserSettings(userId, data.settings);
      }

      // Import AI providers (without API keys for security)
      if (data.aiProviders) {
        for (const provider of data.aiProviders) {
          try {
            await this.createAIProvider(userId, {
              providerId: provider.providerId,
              providerName: provider.providerName,
              baseUrl: provider.baseUrl,
              isEnabled: provider.isEnabled,
              isDefault: provider.isDefault,
              configuration: provider.configuration,
              rateLimits: provider.rateLimits,
            });
          } catch (error) {
            // Skip if provider already exists
            console.warn(`Failed to import provider ${provider.providerId}:`, error);
          }
        }
      }

      // Import model preferences
      if (data.modelPreferences) {
        for (const pref of data.modelPreferences) {
          await this.updateModelPreference(userId, pref.agentType, {
            modelId: pref.modelId,
            providerId: pref.providerId,
            temperature: pref.temperature,
            maxTokens: pref.maxTokens,
            customInstructions: pref.customInstructions,
            retryAttempts: pref.retryAttempts,
            timeout: pref.timeout,
            isActive: pref.isActive,
          });
        }
      }
    } catch (error) {
      throw new Error(`Import failed: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  /**
   * Reset all user settings to defaults
   */
  async resetUserSettings(userId: string): Promise<void> {
    // Delete all custom settings (will recreate defaults on next access)
    await db.delete(userSettings).where(eq(userSettings.userId, userId));
    await db.delete(userAIProviders).where(eq(userAIProviders.userId, userId));
    await db.delete(userModelPreferences).where(eq(userModelPreferences.userId, userId));
  }
}
