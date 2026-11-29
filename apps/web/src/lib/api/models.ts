import { apiCall } from "./client";

export interface AvailableModel {
  id: string;
  name: string;
  modelId?: string;
  provider?: string;
  source?: "account" | "server";
}

export interface ModelsResult {
  success: boolean;
  provider: string;
  models: AvailableModel[];
  validation?: "valid" | "invalid" | "unverified";
  message?: string;
  source?: "account" | "server";
}

export const modelsApi = {
  /**
   * List models available to the authenticated user. The API prefers the
   * provider key saved in Agents / API and falls back to the server key.
   */
  async getGeneral(): Promise<ModelsResult> {
    return apiCall("/models/general");
  },

  /**
   * Detect the provider and list models available for a user-supplied key.
   */
  async detect(apiKey: string, provider?: string): Promise<ModelsResult> {
    const response = await fetch("/api/models/detect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apiKey, provider: provider || undefined }),
    });
    const payload = (await response.json().catch(() => ({}))) as ModelsResult & {
      error?: string;
    };
    if (!response.ok) {
      throw new Error(payload.error || payload.message || "Could not list models for this key.");
    }
    return payload;
  },
};
