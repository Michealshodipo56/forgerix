import { apiCall } from "./client";

export interface NameCandidate {
  name: string;
  style: string;
  rationale: string;
  domains: string[];
}

export interface NamingSuggestRequest {
  idea: string;
  category?: string;
}

export interface NamingSuggestResult {
  candidates: NameCandidate[];
}

export const namingApi = {
  /**
   * Suggest a brandable project name (and candidate domains) for an idea.
   */
  async suggest(request: NamingSuggestRequest): Promise<{
    success: boolean;
    data: NamingSuggestResult;
  }> {
    return apiCall("/naming/suggest", {
      method: "POST",
      body: JSON.stringify(request),
    });
  },
};
