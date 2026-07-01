import type { AIProvider } from "../ai/types";
import type { ProjectContext } from "../pipeline/types";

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
    const techPrefs = input.techPreferences && Object.keys(input.techPreferences).length > 0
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
- core_features: 6-8 key features, each starting with an action verb (e.g., "Upload and organize documents")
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
    context?: ProjectContext
  ): Promise<AnalyzerOutput> {
    const prompt = this.generatePrompt(input);

    // Call AI provider
    const response = await aiProvider.generate(
      [
        {
          role: "system",
          content: "You are an expert software project analyst. You analyze project ideas and generate structured metadata in JSON format.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      {
        model: context?.aiModel,
        temperature: 0.7,
        maxTokens: 1000,
        responseFormat: "json",
      }
    );

    // Parse the response
    const output = this.parseOutput(response.content);

    // Validate the output
    this.validateOutput(output);

    return output;
  }

  /**
   * Parse the AI response into structured output
   */
  private parseOutput(content: string): AnalyzerOutput {
    try {
      // Try to extract JSON from response
      let jsonText = content.trim();

      // Remove markdown code blocks if present
      const codeBlockMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (codeBlockMatch && codeBlockMatch[1]) {
        jsonText = codeBlockMatch[1];
      }

      // Find JSON object
      const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
      if (jsonMatch && jsonMatch[0]) {
        jsonText = jsonMatch[0];
      }

      const parsed = JSON.parse(jsonText);

      // Ensure all required fields exist with defaults
      return {
        project_type: parsed.project_type || "Unknown",
        description: parsed.description || "",
        problem_statement: parsed.problem_statement || "",
        target_users: Array.isArray(parsed.target_users) ? parsed.target_users : [],
        core_features: Array.isArray(parsed.core_features) ? parsed.core_features : [],
        similar_products: Array.isArray(parsed.similar_products) ? parsed.similar_products : [],
        complexity: this.normalizeComplexity(parsed.complexity),
        tech_suggestions: Array.isArray(parsed.tech_suggestions) ? parsed.tech_suggestions : [],
        name_suggestions: Array.isArray(parsed.name_suggestions) ? parsed.name_suggestions : [],
      };
    } catch (error) {
      throw new Error(
        `Failed to parse analyzer output: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  /**
   * Normalize complexity value
   */
  private normalizeComplexity(value: any): "low" | "medium" | "high" {
    if (typeof value !== "string") return "medium";

    const normalized = value.toLowerCase().trim();
    if (normalized === "low") return "low";
    if (normalized === "high") return "high";
    return "medium";
  }

  /**
   * Validate the output against rules
   */
  private validateOutput(output: AnalyzerOutput): void {
    const errors: string[] = [];

    // Validate complexity
    if (!["low", "medium", "high"].includes(output.complexity)) {
      errors.push(`complexity must be "low", "medium", or "high", got: ${output.complexity}`);
    }

    // Validate arrays not empty
    if (output.target_users.length === 0) {
      errors.push("target_users must have at least 1 item");
    }

    if (output.core_features.length === 0) {
      errors.push("core_features must have at least 1 item");
    }

    if (output.core_features.length > 8) {
      errors.push("core_features must have max 8 items");
    }

    if (output.tech_suggestions.length === 0) {
      errors.push("tech_suggestions must have at least 1 item");
    }

    // Validate description length (approximate sentence count)
    const sentenceCount = output.description.split(/[.!?]+/).filter((s) => s.trim().length > 0).length;
    if (sentenceCount > 2) {
      errors.push("description must be max 2 sentences");
    }

    // Validate core features start with verbs (simple heuristic)
    const nonVerbFeatures = output.core_features.filter((feature) => {
      const words = feature.trim().split(/\s+/);
      if (words.length === 0) return true;
      
      const firstWord = words[0]?.toLowerCase() || "";
      // Common action verbs
      const commonVerbs = [
        "create", "manage", "upload", "download", "view", "edit", "delete", "add", "remove",
        "send", "receive", "share", "export", "import", "generate", "analyze", "track",
        "monitor", "search", "filter", "sort", "organize", "integrate", "customize",
        "configure", "schedule", "automate", "sync", "backup", "restore", "publish",
      ];
      return !commonVerbs.includes(firstWord) && !/^[a-z]+ing$/i.test(firstWord);
    });

    if (nonVerbFeatures.length > output.core_features.length / 2) {
      errors.push("Most core_features should start with action verbs");
    }

    // Validate name suggestions format
    output.name_suggestions.forEach((name, index) => {
      const wordCount = name.trim().split(/\s+/).length;
      if (wordCount > 3) {
        errors.push(`name_suggestions[${index}] "${name}" has more than 3 words`);
      }
      if (/[^a-zA-Z0-9\s]/.test(name)) {
        errors.push(`name_suggestions[${index}] "${name}" contains punctuation`);
      }
    });

    if (errors.length > 0) {
      throw new Error(`Analyzer output validation failed:\n${errors.join("\n")}`);
    }
  }

  /**
   * Get the token estimate for this agent
   */
  getTokenEstimate(input: AnalyzerInput): { input: number; output: number } {
    // Rough estimates based on spec
    const inputLength = input.projectName.length + input.projectDescription.length;
    const inputTokens = Math.ceil(inputLength / 4) + 200; // base prompt overhead
    const outputTokens = 200; // typical output size

    return {
      input: inputTokens,
      output: outputTokens,
    };
  }
}

export const analyzerAgent = new AnalyzerAgent();
