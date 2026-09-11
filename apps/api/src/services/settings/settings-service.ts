import bcrypt from "bcrypt";
import { eq, and } from "drizzle-orm";

import { db } from "../../db";
import {
  userSettings,
  userAIProviders,
  userModelPreferences
} from "../../db/schema";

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
  private readonly ENCRYPTION_KEY = process.env.SETTINGS_ENCRYPTION_KEY || "default-key-change-in-production";

  /**
   * Encrypt sensitive data like API keys
   */
  private encryptApiKey(apiKey: string): string {
    // In production, use proper encryption
    // For demo purposes, using base64 encoding
    return Buffer.from(apiKey).toString("base64");
  }

  /**
   * Decrypt sensitive data like API keys
   */
  private decryptApiKey(encryptedKey: string): string {
    try {
      return Buffer.from(encryptedKey, "base64").toString("utf-8");
    } catch {
      return encryptedKey; // Return as-is if decryption fails
    }
  }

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
      // Create default settings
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
    // Ensure user settings record exists
    const current = await this.getUserSettings(userId);

    // These columns are jsonb — a plain `.set()` would replace the whole
    // object and silently drop any sibling keys the caller didn't include
    // (e.g. saving just `defaultAiModel` would wipe out `autoSave` etc.).
    // Merge onto the existing stored value instead.
    const merged: Partial<UserSettings> = { ...updates };
    if (updates.preferences) {
      merged.preferences = { ...current.preferences, ...updates.preferences };
    }
    if (updates.notifications) {
      merged.notifications = { ...current.notifications, ...updates.notifications };
    }
    if (updates.privacy) {
      merged.privacy = { ...current.privacy, ...updates.privacy };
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
  async getUserAIProviders(userId: string): Promise<AIProviderConfig[]> {
    const providers = await db
      .select()
      .from(userAIProviders)
      .where(eq(userAIProviders.userId, userId));

    return providers.map(provider => ({
      id: provider.id,
      providerId: provider.providerId,
      providerName: provider.providerName,
      apiKey: provider.apiKey ? this.decryptApiKey(provider.apiKey) : undefined,
      baseUrl: provider.baseUrl || undefined,
      isEnabled: provider.isEnabled,
      isDefault: provider.isDefault,
      configuration: provider.configuration as Record<string, any>,
      rateLimits: provider.rateLimits as Record<string, any>,
      createdAt: provider.createdAt.toISOString(),
      updatedAt: provider.updatedAt.toISOString(),
    }));
  }

  /**
   * Create AI provider configuration
   */
  async createAIProvider(
    userId: string, 
    request: CreateAIProviderRequest
  ): Promise<AIProviderConfig> {
    // If this is set as default, remove default from others
    if (request.isDefault) {
      await db
        .update(userAIProviders)
        .set({ isDefault: false })
        .where(eq(userAIProviders.userId, userId));
    }

    const [provider] = await db
      .insert(userAIProviders)
      .values({
        userId,
        providerId: request.providerId,
        providerName: request.providerName,
        apiKey: request.apiKey ? this.encryptApiKey(request.apiKey) : null,
        baseUrl: request.baseUrl || null,
        isEnabled: request.isEnabled ?? false,
        isDefault: request.isDefault ?? false,
        configuration: request.configuration || {},
        rateLimits: request.rateLimits || {},
      })
      .returning();

    return {
      id: provider.id,
      providerId: provider.providerId,
      providerName: provider.providerName,
      apiKey: request.apiKey,
      baseUrl: provider.baseUrl || undefined,
      isEnabled: provider.isEnabled,
      isDefault: provider.isDefault,
      configuration: provider.configuration as Record<string, any>,
      rateLimits: provider.rateLimits as Record<string, any>,
      createdAt: provider.createdAt.toISOString(),
      updatedAt: provider.updatedAt.toISOString(),
    };
  }

  /**
   * Update AI provider configuration
   */
  async updateAIProvider(
    userId: string, 
    providerId: string, 
    updates: UpdateAIProviderRequest
  ): Promise<AIProviderConfig> {
    // Verify ownership
    const [existing] = await db
      .select()
      .from(userAIProviders)
      .where(and(
        eq(userAIProviders.userId, userId),
        eq(userAIProviders.id, providerId)
      ))
      .limit(1);

    if (!existing) {
      throw new Error("AI provider not found or access denied");
    }

    // If this is set as default, remove default from others
    if (updates.isDefault) {
      await db
        .update(userAIProviders)
        .set({ isDefault: false })
        .where(and(
          eq(userAIProviders.userId, userId),
          eq(userAIProviders.id, providerId)
        ));
    }

    const updateData: any = {
      ...updates,
      updatedAt: new Date(),
    };

    // Encrypt API key if provided
    if (updates.apiKey !== undefined) {
      updateData.apiKey = updates.apiKey ? this.encryptApiKey(updates.apiKey) : null;
    }

    const [updated] = await db
      .update(userAIProviders)
      .set(updateData)
      .where(and(
        eq(userAIProviders.userId, userId),
        eq(userAIProviders.id, providerId)
      ))
      .returning();

    return {
      id: updated.id,
      providerId: updated.providerId,
      providerName: updated.providerName,
      apiKey: updates.apiKey,
      baseUrl: updated.baseUrl || undefined,
      isEnabled: updated.isEnabled,
      isDefault: updated.isDefault,
      configuration: updated.configuration as Record<string, any>,
      rateLimits: updated.rateLimits as Record<string, any>,
      createdAt: updated.createdAt.toISOString(),
      updatedAt: updated.updatedAt.toISOString(),
    };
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
      // Mock implementation - replace with actual provider testing
      const apiKey = this.decryptApiKey(provider.apiKey);
      
      // Simulate API test based on provider type
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // For demo purposes, randomly succeed/fail
      const success = Math.random() > 0.2; // 80% success rate
      
      if (success) {
        return {
          success: true,
          details: {
            provider: provider.providerName,
            status: "connected",
            modelsAvailable: ["gpt-4", "gpt-3.5-turbo"],
            rateLimits: provider.rateLimits,
          },
        };
      } else {
        return {
          success: false,
          error: "Authentication failed",
        };
      }
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : "Connection failed",
      };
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
    const aiProviders = await this.getUserAIProviders(userId);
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
