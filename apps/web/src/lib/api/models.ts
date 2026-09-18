import { apiCall } from "./client";

export interface AvailableModel {
  id: string;
  name: string;
}

export interface ModelsResult {
  success: boolean;
  provider: string;
  models: AvailableModel[];
  validation?: "valid" | "invalid" | "unverified";
  message?: string;
}

export const modelsApi = {
  /**
   * List models available under the server's general AI key
   * (GENERAL_API_KEY / OPENROUTER_API_KEY) — the key actually used for
   * ad-hoc AI features like the domain-name brainstorm and prompt enhancer.
   */
  async getGeneral(): Promise<ModelsResult> {
    return apiCall("/models/general");
  },

  /**
   * Detect the provider and list models available for a user-supplied key.
   */
  async detect(apiKey: string, provider?: string): Promise<ModelsResult> {
    return apiCall("/models/detect", {
      method: "POST",
      body: JSON.stringify({ apiKey, provider: provider || undefined }),
    });
  },
};
