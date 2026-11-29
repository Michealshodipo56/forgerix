import { apiCall } from "./client";

export type NameStyle =
  | "Auto"
  | "Brandable"
  | "Evocative"
  | "Short phrase"
  | "Compound"
  | "Alternate spelling"
  | "Non-English"
  | "Real words";

export type Randomness = "Low" | "Medium" | "High";

export interface NameCandidate {
  name: string;
  style: string;
  rationale: string;
  domains: string[];
}

export interface NamingSuggestRequest {
  idea: string;
  aiModel?: string;
  category?: string;
  style?: NameStyle;
  randomness?: Randomness;
  candidateCount?: number;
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
