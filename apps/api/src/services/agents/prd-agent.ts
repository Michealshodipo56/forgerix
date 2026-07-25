import type { AIProvider } from "../ai/types";
import type { ProjectContext } from "../pipeline/types";

import type { AnalyzerOutput } from "./analyzer-agent";
import type { BusinessAnalysisOutput } from "./business-analysis-agent";
import { PRD_CRAFT_RULES, SHARED_JSON_SYSTEM_RULE } from "./shared-agent-rules";

export interface PRDInput {
  projectName: string;
  projectDescription: string;
  analyzerOutput: AnalyzerOutput;
  businessAnalysisOutput: BusinessAnalysisOutput;
}

export interface PRDOutput {
  title: string;
  overview: string;
  goals: string[];
  user_stories: string[];
  functional_requirements: string[];
  non_functional_requirements: string[];
  out_of_scope: string[];
  assumptions: string[];
  success_metrics: string[];
}

/**
 * PRD Agent
 * Generates Product Requirements Document
 */
export class PRDAgent {
  /**
   * Generate the system prompt for the PRD agent
   */
  private generatePrompt(input: PRDInput): string {
    const analyzer = input.analyzerOutput;
    const business = input.businessAnalysisOutput;

    return `You are the PRD AGENT - a Product Requirements Document specialist.

Your task is to create a comprehensive Product Requirements Document (PRD) that will guide the development team.

PROJECT CONTEXT:
Name: ${input.projectName}
Description: ${input.projectDescription}
Type: ${analyzer.project_type}
Complexity: ${analyzer.complexity}

BUSINESS CONTEXT:
Vision: ${business.vision}
Mission: ${business.mission}
Value Proposition: ${business.value_proposition}

TARGET USERS: ${analyzer.target_users.join(", ")}
CORE FEATURES: ${analyzer.core_features.join(", ")}

BUSINESS GOALS:
${business.business_goals.map((g, i) => `${i + 1}. ${g}`).join("\n")}

SUCCESS CRITERIA:
${business.success_criteria.map((c, i) => `${i + 1}. ${c}`).join("\n")}

INSTRUCTIONS:
Create a detailed Product Requirements Document. Return ONLY valid JSON with the exact structure below.

${PRD_CRAFT_RULES}

REQUIRED OUTPUT STRUCTURE:
{
  "title": "",
  "overview": "",
  "goals": [],
  "user_stories": [],
  "functional_requirements": [],
  "non_functional_requirements": [],
  "out_of_scope": [],
  "assumptions": [],
  "success_metrics": []
}

FIELD DEFINITIONS:

1. title (string):
   - Full descriptive title for the PRD
   - Format: "[Project Name] - Product Requirements Document"

2. overview (string):
   - High-level summary of what will be built
   - 2-3 sentences maximum
   - Focus on value and purpose

3. goals (array of strings):
   - 3-5 measurable product goals
   - Should align with business goals
   - Must be specific and achievable
   - Example: "Enable users to create and manage projects in under 2 minutes"

4. user_stories (array of strings):
   - 4-6 user stories covering key workflows
   - MUST follow exact format: "As a [user], I want [action] so that [benefit]"
   - Cover different user types (from target users)
   - Focus on core features
   - Examples:
     * "As a project manager, I want to create tasks with priorities so that my team knows what to focus on"
     * "As a team member, I want to see my assigned tasks so that I know what to work on next"

5. functional_requirements (array of strings):
   - 5-8 specific features the system MUST have
   - Be concrete and testable
   - Start with action verbs
   - Examples: "System must allow users to create, edit, and delete projects", "System must send email notifications for task assignments"

6. non_functional_requirements (array of strings):
   - 4-6 requirements about HOW the system performs
   - Cover: performance, security, scalability, usability, reliability
   - Must be quantifiable where possible
   - Examples: "API response time < 200ms for 95% of requests", "Support 10,000 concurrent users", "99.9% uptime SLA"

7. out_of_scope (array of strings):
   - 3-5 features explicitly NOT included in v1/MVP
   - Helps prevent scope creep
   - Can be future roadmap items
   - Examples: "Real-time collaboration", "Mobile native apps", "Advanced analytics dashboard"

8. assumptions (array of strings):
   - 3-5 key assumptions for the project
   - Technical, business, or user assumptions
   - Examples: "Users have modern browsers (Chrome 90+)", "Team has access to cloud infrastructure", "Users are familiar with project management concepts"

9. success_metrics (array of strings):
   - 4-6 quantified KPIs to measure success
   - Must be measurable numbers
   - Should align with business success criteria
   - NO vague terms like "fast", "easy", "good"
   - Examples: "< 2 second page load time", "80% feature adoption rate", "NPS score > 50", "< $25 customer acquisition cost"

VALIDATION RULES:
✓ title must include project name
✓ overview must be 2-3 sentences
✓ goals: 3-5 items
✓ user_stories: 4-6 items in exact format "As a [user], I want [action] so that [benefit]"
✓ functional_requirements: 5-8 items starting with verbs
✓ non_functional_requirements: 4-6 items
✓ out_of_scope: 3-5 items (important to prevent scope creep!)
✓ assumptions: 3-5 items
✓ success_metrics: 4-6 items with numbers/measurements
✓ All arrays must have at least 1 item
✓ No markdown formatting inside JSON strings
✓ Return ONLY the JSON object

Begin creating the PRD:`;
  }

  /**
   * Execute the PRD agent
   */
  async execute(
    aiProvider: AIProvider,
    input: PRDInput,
    context?: ProjectContext
  ): Promise<PRDOutput> {
    const prompt = this.generatePrompt(input);

    // Call AI provider
    const response = await aiProvider.generate(
      [
        {
          role: "system",
          content: `You are an expert product manager specializing in clear, comprehensive Product Requirements Documents. ${PRD_CRAFT_RULES} ${SHARED_JSON_SYSTEM_RULE}`,
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      {
        model: context?.aiModel,
        temperature: 0.7,
        maxTokens: 2500,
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
  private parseOutput(content: string): PRDOutput {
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
        title: parsed.title || "",
        overview: parsed.overview || "",
        goals: Array.isArray(parsed.goals) ? parsed.goals : [],
        user_stories: Array.isArray(parsed.user_stories) ? parsed.user_stories : [],
        functional_requirements: Array.isArray(parsed.functional_requirements)
          ? parsed.functional_requirements
          : [],
        non_functional_requirements: Array.isArray(parsed.non_functional_requirements)
          ? parsed.non_functional_requirements
          : [],
        out_of_scope: Array.isArray(parsed.out_of_scope) ? parsed.out_of_scope : [],
        assumptions: Array.isArray(parsed.assumptions) ? parsed.assumptions : [],
        success_metrics: Array.isArray(parsed.success_metrics) ? parsed.success_metrics : [],
      };
    } catch (error) {
      throw new Error(
        `Failed to parse PRD output: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  /**
   * Validate the output against rules
   */
  private validateOutput(output: PRDOutput): void {
    const errors: string[] = [];

    // Validate title
    if (!output.title || output.title.trim().length === 0) {
      errors.push("title cannot be empty");
    }

    // Validate overview length
    const overviewSentences = output.overview
      .split(/[.!?]+/)
      .filter((s) => s.trim().length > 0).length;
    if (overviewSentences < 1 || overviewSentences > 3) {
      errors.push("overview must be 2-3 sentences");
    }

    // Validate goals count
    if (output.goals.length < 3 || output.goals.length > 5) {
      errors.push("goals must have 3-5 items");
    }

    // Validate user stories count and format
    if (output.user_stories.length < 4 || output.user_stories.length > 6) {
      errors.push("user_stories must have 4-6 items");
    }

    // Check user story format
    output.user_stories.forEach((story, index) => {
      if (!story.toLowerCase().includes("as a") || !story.toLowerCase().includes("i want") || !story.toLowerCase().includes("so that")) {
        errors.push(
          `user_stories[${index}] must follow format: "As a [user], I want [action] so that [benefit]"`
        );
      }
    });

    // Validate functional requirements count
    if (output.functional_requirements.length < 5 || output.functional_requirements.length > 8) {
      errors.push("functional_requirements must have 5-8 items");
    }

    // Validate non-functional requirements count
    if (
      output.non_functional_requirements.length < 4 ||
      output.non_functional_requirements.length > 6
    ) {
      errors.push("non_functional_requirements must have 4-6 items");
    }

    // Validate out_of_scope count
    if (output.out_of_scope.length < 3 || output.out_of_scope.length > 5) {
      errors.push("out_of_scope must have 3-5 items");
    }

    // Validate assumptions count
    if (output.assumptions.length < 3 || output.assumptions.length > 5) {
      errors.push("assumptions must have 3-5 items");
    }

    // Validate success_metrics count
    if (output.success_metrics.length < 4 || output.success_metrics.length > 6) {
      errors.push("success_metrics must have 4-6 items");
    }

    // Check success metrics have numbers
    const vagueTerm = /\b(fast|quick|easy|good|better|simple|nice)\b/i;
    output.success_metrics.forEach((metric, index) => {
      if (vagueTerm.test(metric) || !/\d/.test(metric)) {
        errors.push(
          `success_metrics[${index}] must be quantified with numbers, not vague terms`
        );
      }
    });

    // Validate arrays not empty
    if (output.goals.length === 0) {
      errors.push("goals must have at least 1 item");
    }

    if (output.user_stories.length === 0) {
      errors.push("user_stories must have at least 1 item");
    }

    if (output.functional_requirements.length === 0) {
      errors.push("functional_requirements must have at least 1 item");
    }

    if (errors.length > 0) {
      throw new Error(`PRD output validation failed:\n${errors.join("\n")}`);
    }
  }

  /**
   * Get the token estimate for this agent
   */
  getTokenEstimate(input: PRDInput): { input: number; output: number } {
    // Rough estimates
    const inputLength =
      input.projectName.length +
      input.projectDescription.length +
      JSON.stringify(input.analyzerOutput).length +
      JSON.stringify(input.businessAnalysisOutput).length;
    const inputTokens = Math.ceil(inputLength / 4) + 500; // base prompt overhead
    const outputTokens = 1000; // PRD is more detailed

    return {
      input: inputTokens,
      output: outputTokens,
    };
  }
}

export const prdAgent = new PRDAgent();
