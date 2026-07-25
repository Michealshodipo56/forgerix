import type { AIProvider } from "../ai/types";
import type { ProjectContext } from "../pipeline/types";

import type { AnalyzerOutput } from "./analyzer-agent";

export interface BusinessAnalysisInput {
  projectName: string;
  projectDescription: string;
  analyzerOutput: AnalyzerOutput;
  scaleTarget?: string;
}

export interface BusinessAnalysisOutput {
  vision: string;
  mission: string;
  business_goals: string[];
  problem_statement: string;
  market_overview: {
    target_market: string;
    market_size: string;
    competitors: string[];
    competitive_advantage: string;
  };
  value_proposition: string;
  success_criteria: string[];
  assumptions: string[];
  risks: Array<{
    risk: string;
    severity: "low" | "medium" | "high";
    mitigation: string;
  }>;
}

/**
 * Business Analysis Agent
 * Generates comprehensive business strategy and analysis
 */
export class BusinessAnalysisAgent {
  /**
   * Generate the system prompt for the business analysis agent
   */
  private generatePrompt(input: BusinessAnalysisInput): string {
    const analyzer = input.analyzerOutput;

    return `You are the BUSINESS ANALYSIS AGENT.

Your task is to create a comprehensive business analysis for a software project based on the initial project analysis.

PROJECT INFORMATION:
Name: ${input.projectName}
Description: ${input.projectDescription}
Type: ${analyzer.project_type}
Complexity: ${analyzer.complexity}
Target Scale: ${input.scaleTarget || "medium"}

ANALYSIS CONTEXT:
Problem: ${analyzer.problem_statement}
Target Users: ${analyzer.target_users.join(", ")}
Core Features: ${analyzer.core_features.join(", ")}
Similar Products: ${analyzer.similar_products.join(", ")}

INSTRUCTIONS:
Create a strategic business analysis that will guide product development. Return ONLY valid JSON with the exact structure below. Do not include any explanatory text, markdown formatting, or code blocks - just the raw JSON object.

REQUIRED OUTPUT STRUCTURE:
{
  "vision": "",
  "mission": "",
  "business_goals": [],
  "problem_statement": "",
  "market_overview": {
    "target_market": "",
    "market_size": "",
    "competitors": [],
    "competitive_advantage": ""
  },
  "value_proposition": "",
  "success_criteria": [],
  "assumptions": [],
  "risks": []
}

FIELD DEFINITIONS:

1. vision (string):
   - A long-term aspirational statement of what the product aims to achieve
   - Should be inspiring and future-focused
   - 2-3 sentences maximum
   - Example: "To become the leading platform for [category] by empowering [users] to [benefit]"

2. mission (string):
   - A clear statement of the product's purpose and how it serves users
   - Should be actionable and present-focused
   - 2-3 sentences maximum
   - Example: "We provide [solution] to [users] so they can [outcome]"

3. business_goals (array of strings):
   - 4-6 measurable business objectives
   - Should be SMART (Specific, Measurable, Achievable, Relevant, Time-bound)
   - Mix of user acquisition, revenue, engagement, and product goals
   - Examples: "Acquire 10,000 users in first 6 months", "Achieve 40% monthly active user rate"

4. problem_statement (string):
   - Detailed explanation of the problem being solved
   - Include current situation, pain points, and impact
   - 3-4 sentences
   - Based on the analyzer's problem statement but more detailed

5. market_overview (object):
   - target_market: Detailed description of the ideal customer segment (2-3 sentences)
   - market_size: Estimated TAM/SAM/SOM or market description with numbers if possible
   - competitors: Array of 3-5 main competitors (from analyzer + additional research)
   - competitive_advantage: What makes this product different/better (2-3 key differentiators)

6. value_proposition (string):
   - Clear statement of the unique value delivered to users
   - Should answer: "Why should users choose this over alternatives?"
   - 2-3 sentences
   - Focus on benefits, not features

7. success_criteria (array of strings):
   - 5-7 key metrics that define product success
   - Must be quantifiable
   - Examples: "< 2 second page load time", "80% feature adoption rate", "NPS score > 50"

8. assumptions (array of strings):
   - 4-6 key assumptions the business model depends on
   - Technical, market, or user behavior assumptions
   - Examples: "Users are willing to pay for productivity tools", "Technical stack can scale to 100k users"

9. risks (array of objects):
   - 4-6 potential risks to the business
   - Each risk must have: risk (description), severity ("low", "medium", or "high"), mitigation (strategy)
   - Cover technical, market, competitive, and operational risks
   - Example: {"risk": "High customer acquisition cost", "severity": "medium", "mitigation": "Focus on viral growth and referrals"}

VALIDATION RULES:
✓ vision and mission must be 2-3 sentences each
✓ business_goals must have 4-6 items
✓ success_criteria must be quantifiable metrics (include numbers or measurable outcomes)
✓ risks array must have 4-6 items
✓ Each risk severity must be exactly "low", "medium", or "high"
✓ All arrays must have at least 1 item
✓ market_overview.competitors should include those from analyzer + additional ones
✓ Return ONLY the JSON object

Begin your analysis:`;
  }

  /**
   * Execute the business analysis agent
   */
  async execute(
    aiProvider: AIProvider,
    input: BusinessAnalysisInput,
    context?: ProjectContext
  ): Promise<BusinessAnalysisOutput> {
    const prompt = this.generatePrompt(input);

    // Call AI provider
    const response = await aiProvider.generate(
      [
        {
          role: "system",
          content: "You are an expert business strategist and product manager. You analyze software projects and create comprehensive business strategies in JSON format.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      {
        model: context?.aiModel,
        temperature: 0.7,
        maxTokens: 2000,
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
  private parseOutput(content: string): BusinessAnalysisOutput {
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
        vision: parsed.vision || "",
        mission: parsed.mission || "",
        business_goals: Array.isArray(parsed.business_goals) ? parsed.business_goals : [],
        problem_statement: parsed.problem_statement || "",
        market_overview: {
          target_market: parsed.market_overview?.target_market || "",
          market_size: parsed.market_overview?.market_size || "",
          competitors: Array.isArray(parsed.market_overview?.competitors)
            ? parsed.market_overview.competitors
            : [],
          competitive_advantage: parsed.market_overview?.competitive_advantage || "",
        },
        value_proposition: parsed.value_proposition || "",
        success_criteria: Array.isArray(parsed.success_criteria) ? parsed.success_criteria : [],
        assumptions: Array.isArray(parsed.assumptions) ? parsed.assumptions : [],
        risks: Array.isArray(parsed.risks)
          ? parsed.risks.map((r: any) => ({
              risk: r.risk || "",
              severity: this.normalizeSeverity(r.severity),
              mitigation: r.mitigation || "",
            }))
          : [],
      };
    } catch (error) {
      throw new Error(
        `Failed to parse business analysis output: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  /**
   * Normalize severity value
   */
  private normalizeSeverity(value: any): "low" | "medium" | "high" {
    if (typeof value !== "string") return "medium";

    const normalized = value.toLowerCase().trim();
    if (normalized === "low") return "low";
    if (normalized === "high") return "high";
    return "medium";
  }

  /**
   * Validate the output against rules
   */
  private validateOutput(output: BusinessAnalysisOutput): void {
    const errors: string[] = [];

    // Validate vision and mission length
    const visionSentences = output.vision.split(/[.!?]+/).filter((s) => s.trim().length > 0).length;
    if (visionSentences < 1 || visionSentences > 3) {
      errors.push("vision must be 2-3 sentences");
    }

    const missionSentences = output.mission.split(/[.!?]+/).filter((s) => s.trim().length > 0).length;
    if (missionSentences < 1 || missionSentences > 3) {
      errors.push("mission must be 2-3 sentences");
    }

    // Validate business_goals count
    if (output.business_goals.length < 4 || output.business_goals.length > 6) {
      errors.push("business_goals must have 4-6 items");
    }

    // Validate success_criteria count
    if (output.success_criteria.length < 5 || output.success_criteria.length > 7) {
      errors.push("success_criteria must have 5-7 items");
    }

    // Validate arrays not empty
    if (output.business_goals.length === 0) {
      errors.push("business_goals must have at least 1 item");
    }

    if (output.success_criteria.length === 0) {
      errors.push("success_criteria must have at least 1 item");
    }

    if (output.assumptions.length === 0) {
      errors.push("assumptions must have at least 1 item");
    }

    if (output.risks.length === 0) {
      errors.push("risks must have at least 1 item");
    }

    // Validate risks count
    if (output.risks.length < 4 || output.risks.length > 6) {
      errors.push("risks must have 4-6 items");
    }

    // Validate risk severities
    output.risks.forEach((risk, index) => {
      if (!["low", "medium", "high"].includes(risk.severity)) {
        errors.push(`risks[${index}].severity must be "low", "medium", or "high"`);
      }
    });

    // Validate market_overview.competitors
    if (output.market_overview.competitors.length === 0) {
      errors.push("market_overview.competitors must have at least 1 item");
    }

    // Validate problem_statement not empty
    if (!output.problem_statement || output.problem_statement.trim().length === 0) {
      errors.push("problem_statement cannot be empty");
    }

    // Validate value_proposition not empty
    if (!output.value_proposition || output.value_proposition.trim().length === 0) {
      errors.push("value_proposition cannot be empty");
    }

    if (errors.length > 0) {
      throw new Error(`Business analysis output validation failed:\n${errors.join("\n")}`);
    }
  }

  /**
   * Get the token estimate for this agent
   */
  getTokenEstimate(input: BusinessAnalysisInput): { input: number; output: number } {
    // Rough estimates
    const inputLength =
      input.projectName.length +
      input.projectDescription.length +
      JSON.stringify(input.analyzerOutput).length;
    const inputTokens = Math.ceil(inputLength / 4) + 400; // base prompt overhead
    const outputTokens = 800; // larger output than analyzer

    return {
      input: inputTokens,
      output: outputTokens,
    };
  }
}

export const businessAnalysisAgent = new BusinessAnalysisAgent();
