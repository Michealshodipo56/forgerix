import type { AIProvider } from "../ai/types";
import type { ProjectContext } from "../pipeline/types";

import { extractJsonObject } from "./json-utils";

export interface AnalyzerInput {
  projectName: string;
  projectDescription: string;
  techPreferences?: Record<string, any>;
  scaleTarget?: string;
}

export interface AnalyzerOutput {
  project_type: string;
  description: string;
  problem_statement: string;
  target_users: string[];
  core_features: string[];
  similar_products: string[];
  complexity: "low" | "medium" | "high";
  tech_suggestions: string[];
  name_suggestions: string[];
}

/**
 * Analyzer Agent
 * Entry point agent that analyzes the project idea and generates structured metadata
 */
export class AnalyzerAgent {
  /**
   * Generate the system prompt for the analyzer agent
   */
  private generatePrompt(input: AnalyzerInput): string {
    const techPrefs =
      input.techPreferences && Object.keys(input.techPreferences).length > 0
        ? `\n\nUser's Technology Preferences:\n${JSON.stringify(input.techPreferences, null, 2)}`
        : "";

    const scaleInfo = input.scaleTarget
      ? `\n\nTarget Scale: ${input.scaleTarget}`
      : "";

    return `You are the ANALYZER AGENT.

Your task is to analyze a software project idea and convert it into structured metadata that will guide all downstream agents.

PROJECT INFORMATION:
Name: ${input.projectName}
Description: ${input.projectDescription}${techPrefs}${scaleInfo}

INSTRUCTIONS:
Analyze this project carefully and return ONLY valid JSON with the exact structure below. Do not include any explanatory text, markdown formatting, or code blocks - just the raw JSON object.
Keep every string concise so the full object fits in one response.

REQUIRED OUTPUT STRUCTURE:
{
  "project_type": "",
  "description": "",
  "problem_statement": "",
  "target_users": [],
  "core_features": [],
  "similar_products": [],
  "complexity": "",
  "tech_suggestions": [],
  "name_suggestions": []
}

FIELD DEFINITIONS:
- project_type: Category like "SaaS", "Mobile App", "API", "E-commerce", "Internal Tool", etc.
- description: A concise 1-2 sentence summary of what the project does
- problem_statement: The core problem or pain point this project solves
- target_users: 2-4 specific user segments who will benefit (e.g., "Small business owners", "Content creators")
- core_features: 5-7 key features, each starting with an action verb (e.g., "Upload and organize documents")
- similar_products: 2-4 existing products or competitors in this space
- complexity: Must be exactly "low", "medium", or "high" based on technical requirements
- tech_suggestions: 3-5 specific technologies well-suited for this project
- name_suggestions: 3-5 creative, brandable names (2-3 words max, no punctuation)

VALIDATION RULES:
✓ complexity must be exactly "low", "medium", or "high"
✓ core_features must start with action verbs
✓ All arrays must have at least 1 item
✓ description must be max 2 sentences
✓ name_suggestions must be 2-3 words, no punctuation
✓ Return ONLY the JSON object

Begin your analysis:`;
  }

  /**
   * Execute the analyzer agent
   */
  async execute(
    aiProvider: AIProvider,
    input: AnalyzerInput,
    context?: ProjectContext,
  ): Promise<AnalyzerOutput> {
    const prompt = this.generatePrompt(input);
    const messages = [
      {
        role: "system" as const,
        content:
          "You are an expert software project analyst. Reply with a single complete JSON object only. No markdown.",
      },
      {
        role: "user" as const,
        content: prompt,
      },
    ];

    // First try with JSON mode; some providers truncate or mishandle it — retry without.
    let firstError: unknown;
    try {
      const response = await aiProvider.generate(messages, {
        model: context?.aiModel,
        temperature: 0.4,
        responseFormat: "json",
      });
      return this.finalize(response.content || "");
    } catch (err) {
      firstError = err;
    }

    const response = await aiProvider.generate(messages, {
      model: context?.aiModel,
      temperature: 0.3,
    });
    try {
      return this.finalize(response.content || "");
    } catch {
      throw firstError instanceof Error
        ? firstError
        : new Error("Failed to parse analyzer output");
    }
  }

  private finalize(content: string): AnalyzerOutput {
    const output = this.parseOutput(content);
    this.validateOutput(output);
    return output;
  }

  /**
   * Parse the AI response into structured output
   */
  private parseOutput(content: string): AnalyzerOutput {
    try {
      const parsed = extractJsonObject(content) as Record<string, unknown>;

      return {
        project_type: String(parsed.project_type || "Unknown"),
        description: String(parsed.description || ""),
        problem_statement: String(parsed.problem_statement || ""),
        target_users: Array.isArray(parsed.target_users)
          ? parsed.target_users.map(String)
          : [],
        core_features: Array.isArray(parsed.core_features)
          ? parsed.core_features.map(String)
          : [],
        similar_products: Array.isArray(parsed.similar_products)
          ? parsed.similar_products.map(String)
          : [],
        complexity: this.normalizeComplexity(parsed.complexity),
        tech_suggestions: Array.isArray(parsed.tech_suggestions)
          ? parsed.tech_suggestions.map(String)
          : [],
        name_suggestions: Array.isArray(parsed.name_suggestions)
          ? parsed.name_suggestions.map(String)
          : [],
      };
    } catch (error) {
      throw new Error(
        `Failed to parse analyzer output: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  }

  /**
   * Normalize complexity value
   */
  private normalizeComplexity(value: unknown): "low" | "medium" | "high" {
    if (typeof value !== "string") return "medium";

    const normalized = value.toLowerCase().trim();
    if (normalized === "low") return "low";
    if (normalized === "high") return "high";
    return "medium";
  }

  /**
   * Soft validation — fill gaps instead of hard-failing the whole pipeline
   */
  private validateOutput(output: AnalyzerOutput): void {
    if (!output.description) {
      output.description =
        "A software product derived from the provided project idea.";
    }
    if (!output.problem_statement) {
      output.problem_statement =
        "Addresses an unmet need described in the project brief.";
    }
    if (output.target_users.length === 0) {
      output.target_users = ["Primary end users", "Operators"];
    }
    if (output.core_features.length === 0) {
      output.core_features = [
        "Capture user requirements",
        "Process core workflows",
        "Display status and results",
      ];
    }
    if (output.tech_suggestions.length === 0) {
      output.tech_suggestions = ["TypeScript", "PostgreSQL", "Docker"];
    }
    if (output.similar_products.length === 0) {
      output.similar_products = ["Comparable SaaS tools"];
    }
    if (output.name_suggestions.length === 0) {
      output.name_suggestions = ["Forge Kit", "Anchor Lab", "Rail Hub"];
    }
    if (output.core_features.length > 8) {
      output.core_features = output.core_features.slice(0, 8);
    }
    output.complexity = this.normalizeComplexity(output.complexity);
  }

  /**
   * Get the token estimate for this agent
   */
  getTokenEstimate(input: AnalyzerInput): { input: number; output: number } {
    const inputLength =
      input.projectName.length + input.projectDescription.length;
    const inputTokens = Math.ceil(inputLength / 4) + 200;
    const outputTokens = 600;

    return {
      input: inputTokens,
      output: outputTokens,
    };
  }
}

export const analyzerAgent = new AnalyzerAgent();
