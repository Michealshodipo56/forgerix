export interface UserSettings {
  theme: "light" | "dark" | "system";
  language: string;
  timezone: string;
  dateFormat: string;
  timeFormat: "12h" | "24h";
  notifications: {
    email: boolean;
    push: boolean;
    generationComplete: boolean;
    weeklyReport: boolean;
    newFeatures: boolean;
    marketing: boolean;
  };
  privacy: {
    profilePublic: boolean;
    shareUsageData: boolean;
    allowAnalytics: boolean;
  };
  preferences: {
    autoSave: boolean;
    defaultProjectVisibility: "public" | "private";
    compactMode: boolean;
    showTutorials: boolean;
    /** Model id used for AI features that don't let the user pick one per-call (e.g. domain brainstorm). */
    defaultAiModel?: string | null;
    /** Pre-selected format for the project export dialog. */
    defaultExportFormat?: "markdown" | "pdf" | "json" | "zip";
  };
}

export interface AIProviderConfig {
  id: string;
  providerId: string;
  providerName: string;
  hasKey?: boolean;
  /** Compatibility with older API responses; not exposed by current servers. */
  apiKey?: string;
  baseUrl?: string;
  isEnabled: boolean;
  isDefault: boolean;
  configuration: Record<string, any>;
  rateLimits: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface ModelPreference {
  id: string;
  agentType: string;
  modelId?: string;
  providerId?: string;
  temperature: number;
  maxTokens: number;
  customInstructions?: string;
  retryAttempts: number;
  timeout: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAIProviderRequest {
  providerId: string;
  providerName: string;
  apiKey?: string;
  baseUrl?: string;
  isEnabled?: boolean;
  isDefault?: boolean;
  configuration?: Record<string, any>;
  rateLimits?: Record<string, any>;
}

export interface UpdateAIProviderRequest {
  providerName?: string;
  apiKey?: string;
  baseUrl?: string;
  isEnabled?: boolean;
  isDefault?: boolean;
  configuration?: Record<string, any>;
  rateLimits?: Record<string, any>;
}

export interface UpdateModelPreferenceRequest {
  modelId?: string;
  providerId?: string;
  temperature?: number;
  maxTokens?: number;
  customInstructions?: string;
  retryAttempts?: number;
  timeout?: number;
  isActive?: boolean;
}

export interface AIProviderTestResult {
  success: boolean;
  error?: string;
  details?: Record<string, any>;
}

export interface SettingsExportData {
  settings: UserSettings;
  aiProviders: Omit<AIProviderConfig, "apiKey">[];
  modelPreferences: ModelPreference[];
  exportedAt: string;
  version: string;
}

import { getApiBaseUrl } from "./base-url";
import { apiCall, getBearerToken } from "./client";


export const settingsApi = {
  // User Settings

  /**
   * Get user settings
   */
  async getUserSettings(signal?: AbortSignal): Promise<{ success: boolean; data: UserSettings }> {
    return apiCall("/settings", { signal });
  },

  /**
   * Update user settings. Nested objects (notifications/privacy/preferences)
   * are merged server-side, so a partial nested object only touches the
   * keys you pass — sibling keys are preserved.
   */
  async updateUserSettings(updates: {
    theme?: UserSettings["theme"];
    language?: string;
    timezone?: string;
    dateFormat?: string;
    timeFormat?: UserSettings["timeFormat"];
    notifications?: Partial<UserSettings["notifications"]>;
    privacy?: Partial<UserSettings["privacy"]>;
    preferences?: Partial<UserSettings["preferences"]>;
  }, signal?: AbortSignal): Promise<{
    success: boolean;
    data: UserSettings;
    message: string;
  }> {
    return apiCall("/settings", {
      method: "PATCH",
      signal,
      body: JSON.stringify(updates),
    });
  },

  /**
   * Reset user settings to defaults
   */
  async resetUserSettings(signal?: AbortSignal): Promise<{ success: boolean; message: string }> {
    return apiCall("/settings/reset", {
      method: "POST",
      signal,
    });
  },

  /**
   * Export user settings
   */
  async exportUserSettings(): Promise<Blob> {
    const token = await getBearerToken();
    
    const response = await fetch(`${getApiBaseUrl()}/settings/export`, {
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    });

    if (!response.ok) {
      throw new Error(`Export failed: ${response.status}`);
    }

    return response.blob();
  },

  /**
   * Import user settings
   */
  async importUserSettings(data: Partial<SettingsExportData>): Promise<{
    success: boolean;
    message: string;
  }> {
    return apiCall("/settings/import", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  // AI Providers

  /**
   * Get user AI providers
   */
  async getAIProviders(): Promise<{ success: boolean; data: AIProviderConfig[] }> {
    return apiCall("/settings/ai-providers");
  },

  /**
   * Create AI provider
   */
  async createAIProvider(data: CreateAIProviderRequest): Promise<{
    success: boolean;
    data: AIProviderConfig;
    message: string;
  }> {
    return apiCall("/settings/ai-providers", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  /**
   * Update AI provider
   */
  async updateAIProvider(
    providerId: string,
    updates: UpdateAIProviderRequest
  ): Promise<{
    success: boolean;
    data: AIProviderConfig;
    message: string;
  }> {
    return apiCall(`/settings/ai-providers/${providerId}`, {
      method: "PATCH",
      body: JSON.stringify(updates),
    });
  },

  /**
   * Delete AI provider
   */
  async deleteAIProvider(providerId: string): Promise<{
    success: boolean;
    message: string;
  }> {
    return apiCall(`/settings/ai-providers/${providerId}`, {
      method: "DELETE",
    });
  },

  /**
   * Test AI provider connection
   */
  async testAIProvider(providerId: string): Promise<{
    success: boolean;
    data: AIProviderTestResult;
  }> {
    return apiCall(`/settings/ai-providers/${providerId}/test`, {
      method: "POST",
    });
  },

  // Model Preferences

  /**
   * Get model preferences
   */
  async getModelPreferences(): Promise<{ success: boolean; data: ModelPreference[] }> {
    return apiCall("/settings/model-preferences");
  },

  /**
   * Update model preference for agent type
   */
  async updateModelPreference(
    agentType: string,
    updates: UpdateModelPreferenceRequest
  ): Promise<{
    success: boolean;
    data: ModelPreference;
    message: string;
  }> {
    return apiCall(`/settings/model-preferences/${agentType}`, {
      method: "PATCH",
      body: JSON.stringify(updates),
    });
  },

  /**
   * Reset model preferences
   */
  async resetModelPreferences(): Promise<{ success: boolean; message: string }> {
    return apiCall("/settings/model-preferences/reset", {
      method: "POST",
    });
  },
};