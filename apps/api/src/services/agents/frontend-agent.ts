import type { AIProvider } from "../ai/types";
import type { ProjectContext } from "../pipeline/types";

import type { AnalyzerOutput } from "./analyzer-agent";
import type { ArchitectureOutput } from "./architecture-agent";
import type { BackendOutput } from "./backend-agent";
import type { PRDOutput } from "./prd-agent";
import type { UserStoriesOutput } from "./user-stories-agent";

export interface FrontendPage {
  name: string;
  route: string;
  components: string[];
  purpose: string;
}

export interface FrontendComponent {
  name: string;
  type: string;
  props: string[];
}

export interface FrontendInput {
  projectName: string;
  projectDescription: string;
  analyzerOutput: AnalyzerOutput;
  prdOutput: PRDOutput;
  userStoriesOutput: UserStoriesOutput;
  architectureOutput: ArchitectureOutput;
  backendOutput: BackendOutput;
}

export interface FrontendOutput {
  pages: FrontendPage[];
  components: FrontendComponent[];
  state_management: string[];
  routing_strategy: string;
  styling_approach: string;
  performance_optimizations: string[];
}

/**
 * Frontend Agent
 * Generates frontend application design, including page layouts, component structures, state systems, routing, and optimization plans.
 */
export class FrontendAgent {
  /**
   * Generate the system prompt for the frontend agent
   */
  private generatePrompt(input: FrontendInput): string {
    const analyzer = input.analyzerOutput || {} as AnalyzerOutput;
    const prd = input.prdOutput || {} as PRDOutput;
    const userStories = input.userStoriesOutput || {} as UserStoriesOutput;
    const architecture = input.architectureOutput || {} as ArchitectureOutput;
    const backend = input.backendOutput || {} as BackendOutput;

    const framework = (architecture.frontend && architecture.frontend.framework) || "Next.js";
    const styling = (architecture.frontend && architecture.frontend.styling) || "Tailwind CSS";

    return `You are the FRONTEND ARCHITECT AGENT - a senior UI/UX engineer and frontend architect.

Your task is to design a complete, production-ready frontend architecture based on the specifications.

PROJECT CONTEXT:
Name: ${input.projectName || "Unnamed Project"}
Description: ${input.projectDescription || "No description provided"}
Type: ${analyzer.project_type || "Web App"}
Complexity: ${analyzer.complexity || "Medium"}

ARCHITECTURE LAYER STRATEGY:
- Frontend Framework: ${framework}
- Styling Approach Choice: ${styling}
- Target User Segments: ${analyzer.target_users?.join(", ") || "General users"}

FUNCTIONAL REQUIREMENTS:
${prd.functional_requirements?.map((r: string, i: number) => `${i + 1}. ${r}`).join("\n") || "N/A"}

USER STORIES SUMMARY:
- Epics: ${userStories.epics?.map((e: { name: string }) => e.name).join(", ") || "N/A"}
- Total Stories: ${userStories.stories?.length || 0}

BACKEND SERVICE DEPENDENCIES:
- Services: ${backend.services?.map((s: { name: string }) => s.name).join(", ") || "N/A"}

INSTRUCTIONS:
Design the frontend pages, reusable components, and client-side setup. Return ONLY valid JSON with the exact structure below.

REQUIRED JSON OUTPUT STRUCTURE:
{
  "pages": [
    {
      "name": "Home",
      "route": "/",
      "components": ["Header", "Hero"],
      "purpose": "Landing page with main value proposition"
    }
  ],
  "components": [
    {
      "name": "Button",
      "type": "Atom",
      "props": ["label", "onClick", "variant"]
    }
  ],
  "state_management": [
    "Global auth state"
  ],
  "routing_strategy": "File-based routing with App Router",
  "styling_approach": "Tailwind CSS with CSS modules",
  "performance_optimizations": [
    "Code splitting"
  ]
}

VALIDATION RULES:
✓ pages: Array of 4-10 page objects. Each must have name, route, components (string array), and purpose.
✓ components: Array of 5-15 component objects. Each must have name, type (e.g. Atom, Molecule, Organism, Template), and props (string array).
✓ state_management: Array of 3-6 strings outlining global/local state management needs.
✓ routing_strategy: Non-empty string.
✓ styling_approach: Non-empty string.
✓ performance_optimizations: Array of 3-6 strings covering client-side performance.
✓ Return ONLY valid JSON. No markdown backticks.`;
  }

  /**
   * Execute the frontend agent
   */
  async execute(
    aiProvider: AIProvider,
    input: FrontendInput,
    context?: ProjectContext
  ): Promise<FrontendOutput> {
    const prompt = this.generatePrompt(input);

    const response = await aiProvider.generate(
      [
        {
          role: "system",
          content:
            "You are a senior frontend architect specializing in designing clean react/next.js architectures, modular component hierarchies, state management, and optimization strategies in JSON format.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      {
        model: context?.aiModel,
        temperature: 0.7,
        maxTokens: 3000,
        responseFormat: "json",
      }
    );

    const output = this.parseOutput(response.content);
    this.validateOutput(output);
    return output;
  }

  /**
   * Parse the AI response into structured output
   */
  private parseOutput(content: string): FrontendOutput {
    try {
      let jsonText = content.trim();

      const codeBlockMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (codeBlockMatch && codeBlockMatch[1]) {
        jsonText = codeBlockMatch[1];
      }

      const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
      if (jsonMatch && jsonMatch[0]) {
        jsonText = jsonMatch[0];
      }

      const parsed = JSON.parse(jsonText) as Record<string, unknown>;

      return {
        pages: Array.isArray(parsed.pages) ? (parsed.pages as FrontendPage[]) : [],
        components: Array.isArray(parsed.components) ? (parsed.components as FrontendComponent[]) : [],
        state_management: Array.isArray(parsed.state_management) ? (parsed.state_management as string[]) : [],
        routing_strategy: typeof parsed.routing_strategy === "string" ? parsed.routing_strategy : "",
        styling_approach: typeof parsed.styling_approach === "string" ? parsed.styling_approach : "",
        performance_optimizations: Array.isArray(parsed.performance_optimizations) ? (parsed.performance_optimizations as string[]) : [],
      };
    } catch (error) {
      throw new Error(
        `Failed to parse Frontend output: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  /**
   * Validate structural rules of the frontend output
   */
  private validateOutput(output: FrontendOutput): void {
    const errors: string[] = [];

    if (output.pages.length < 4 || output.pages.length > 10) {
      errors.push("pages must contain 4 to 10 page objects");
    }

    output.pages.forEach((page, index) => {
      if (!page.name || page.name.trim().length === 0) {
        errors.push(`pages[${index}].name cannot be empty`);
      }
      if (!page.route || page.route.trim().length === 0) {
        errors.push(`pages[${index}].route cannot be empty`);
      }
      if (!Array.isArray(page.components) || page.components.length === 0) {
        errors.push(`pages[${index}].components must have at least 1 component name`);
      }
      if (!page.purpose || page.purpose.trim().length === 0) {
        errors.push(`pages[${index}].purpose cannot be empty`);
      }
    });

    if (output.components.length < 5 || output.components.length > 15) {
      errors.push("components must contain 5 to 15 component objects");
    }

    output.components.forEach((component, index) => {
      if (!component.name || component.name.trim().length === 0) {
        errors.push(`components[${index}].name cannot be empty`);
      }
      if (!component.type || component.type.trim().length === 0) {
        errors.push(`components[${index}].type cannot be empty`);
      }
      if (!Array.isArray(component.props)) {
        errors.push(`components[${index}].props must be an array`);
      }
    });

    if (output.state_management.length < 3 || output.state_management.length > 8) {
      errors.push("state_management must have 3 to 8 items");
    }

    if (!output.routing_strategy || output.routing_strategy.trim().length === 0) {
      errors.push("routing_strategy cannot be empty");
    }

    if (!output.styling_approach || output.styling_approach.trim().length === 0) {
      errors.push("styling_approach cannot be empty");
    }

    if (output.performance_optimizations.length < 3 || output.performance_optimizations.length > 8) {
      errors.push("performance_optimizations must have 3 to 8 items");
    }

    if (errors.length > 0) {
      throw new Error(`Frontend output validation failed:\n${errors.join("\n")}`);
    }
  }

  /**
   * Get the token estimate for this agent
   */
  getTokenEstimate(input: FrontendInput): { input: number; output: number } {
    const inputLength =
      (input.projectName || "").length +
      (input.projectDescription || "").length +
      JSON.stringify(input.analyzerOutput || {}).length +
      JSON.stringify(input.prdOutput || {}).length +
      JSON.stringify(input.userStoriesOutput || {}).length +
      JSON.stringify(input.architectureOutput || {}).length +
      JSON.stringify(input.backendOutput || {}).length;
    const inputTokens = Math.ceil(inputLength / 4) + 1000;
    const outputTokens = 1500;

    return {
      input: inputTokens,
      output: outputTokens,
    };
  }
}

export const frontendAgent = new FrontendAgent();
