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
  apiKey?: string;
  hasKey?: boolean;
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

export interface SettingsExportData {
  settings: UserSettings;
  aiProviders: Omit<AIProviderConfig, "apiKey">[];
  modelPreferences: ModelPreference[];
  exportedAt: string;
  version: string;
}