import { apiCall } from "./client";

export type EnhancementLevel = "Standard" | "Detailed" | "Advanced";

export interface EnhancePromptRequest {
  prompt: string;
  level: EnhancementLevel;
  creativity: number;
  targetModel?: string;
  aiModel?: string;
}

export interface EnhancePromptResult {
  enhancedPrompt: string;
  qualityScore: number;
  improvementsApplied: string[];
  assumptions: string[];
}

export const promptsApi = {
  /**
   * Enhance a rough prompt into a clear, structured, model-ready prompt.
   */
  async enhance(request: EnhancePromptRequest): Promise<{
    success: boolean;
    data: EnhancePromptResult;
  }> {
    return apiCall("/prompts/enhance", {
      method: "POST",
      body: JSON.stringify(request),
    });
  },
};
