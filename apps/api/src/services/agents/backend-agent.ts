import type { AIProvider } from "../ai/types";
import type { ProjectContext } from "../pipeline/types";

import type { AnalyzerOutput } from "./analyzer-agent";
import type { ArchitectureOutput } from "./architecture-agent";
import type { DatabaseOutput } from "./database-agent";
import type { PRDOutput } from "./prd-agent";
import type { UserStoriesOutput } from "./user-stories-agent";


export interface BackendService {
  name: string;
  responsibility: string;
  endpoints: string[];
  dependencies: string[];
}

export interface BackendInput {
  projectName: string;
  projectDescription: string;
  analyzerOutput: AnalyzerOutput;
  prdOutput: PRDOutput;
  userStoriesOutput: UserStoriesOutput;
  architectureOutput: ArchitectureOutput;
  databaseOutput: DatabaseOutput;
}

export interface BackendOutput {
  services: BackendService[];
  middleware: string[];
  error_handling: string[];
  validation_strategy: string;
  authentication_flow: string;
  business_logic_notes: string[];
}

/**
 * Backend Agent
 * Generates backend architecture design, including services, endpoints, middleware, and logic design.
 */
export class BackendAgent {
  /**
   * Generate the system prompt for the backend agent
   */
  private generatePrompt(input: BackendInput): string {
    const analyzer = input.analyzerOutput;
    const prd = input.prdOutput;
    const userStories = input.userStoriesOutput;
    const architecture = input.architectureOutput;
    const database = input.databaseOutput;

    return `You are the BACKEND ARCHITECT AGENT - a software architect specializing in designing highly scalable, maintainable, secure backend systems.

Your task is to design a complete backend architecture based on requirements, architecture choices, database schema, and user stories.

PROJECT CONTEXT:
Name: ${input.projectName}
Description: ${input.projectDescription}
Type: ${analyzer.project_type || "Web App"}
Complexity: ${analyzer.complexity || "Medium"}

ARCHITECTURE LAYER STRATEGY:
- Framework: ${architecture.backend?.framework || "Express/Fastify"}
- Primary Database: ${database.database_type || "PostgreSQL"}
- Caching: ${architecture.database?.caching || "Redis"}

FUNCTIONAL REQUIREMENTS:
${prd.functional_requirements?.map((r, i) => `${i + 1}. ${r}`).join("\n") || "N/A"}

USER STORIES:
- Epics: ${userStories.epics?.map((e) => e.name).join(", ") || "N/A"}
- Total Stories: ${userStories.stories?.length || 0}

DATABASE MODEL OVERVIEW:
- Tables: ${database.tables?.map((t) => t.name).join(", ") || "N/A"}

INSTRUCTIONS:
Design a production-ready backend architecture detailed design. Return ONLY valid JSON matching the exact structure below. No explanation, markdown ticks, or comments outside the JSON is permitted.

REQUIRED JSON OUTPUT STRUCTURE:
{
  "services": [
    {
      "name": "AuthService",
      "responsibility": "Handle authentication and session management",
      "endpoints": ["POST /login", "POST /register"],
      "dependencies": ["Database", "JWT"]
    }
  ],
  "middleware": [
    "Authentication",
    "Request logging"
  ],
  "error_handling": [
    "Global error handler"
  ],
  "validation_strategy": "Use Zod for schema validation",
  "authentication_flow": "JWT tokens with HTTP-only cookies",
  "business_logic_notes": [
    "Use dependency injection"
  ]
}

VALIDATION RULES:
✓ services: Array of 3-8 service objects. Each must have name, responsibility, (non-empty) endpoints array, and dependencies array.
✓ middleware: Array of 3-6 strings defining interceptors / middleware.
✓ error_handling: Array of 3-5 strings describing error parsing/logging strategies.
✓ validation_strategy: Non-empty string.
✓ authentication_flow: Non-empty string.
✓ business_logic_notes: Array of 3-6 strings detailing architectural design notes (e.g. repository pattern, clean architecture).
✓ Return ONLY valid JSON. No markdown backticks.`;
  }

  /**
   * Execute the backend agent
   */
  async execute(
    aiProvider: AIProvider,
    input: BackendInput,
    context?: ProjectContext
  ): Promise<BackendOutput> {
    const prompt = this.generatePrompt(input);

    const response = await aiProvider.generate(
      [
        {
          role: "system",
          content:
            "You are a senior backend architect who designs modular backend architectures, service interfaces, middleware layers, and auth flows in JSON format.",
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
  private parseOutput(content: string): BackendOutput {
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
        services: Array.isArray(parsed.services) ? (parsed.services as BackendService[]) : [],
        middleware: Array.isArray(parsed.middleware) ? (parsed.middleware as string[]) : [],
        error_handling: Array.isArray(parsed.error_handling) ? (parsed.error_handling as string[]) : [],
        validation_strategy: typeof parsed.validation_strategy === "string" ? parsed.validation_strategy : "",
        authentication_flow: typeof parsed.authentication_flow === "string" ? parsed.authentication_flow : "",
        business_logic_notes: Array.isArray(parsed.business_logic_notes) ? (parsed.business_logic_notes as string[]) : [],
      };
    } catch (error) {
      throw new Error(
        `Failed to parse Backend output: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  /**
   * Validate the output against structural rules
   */
  private validateOutput(output: BackendOutput): void {
    const errors: string[] = [];

    if (output.services.length < 3 || output.services.length > 8) {
      errors.push("services must contain 3 to 8 service objects");
    }

    output.services.forEach((service, index) => {
      if (!service.name || service.name.trim().length === 0) {
        errors.push(`services[${index}].name cannot be empty`);
      }
      if (!service.responsibility || service.responsibility.trim().length === 0) {
        errors.push(`services[${index}].responsibility cannot be empty`);
      }
      if (!Array.isArray(service.endpoints) || service.endpoints.length === 0) {
        errors.push(`services[${index}].endpoints must have at least 1 endpoint`);
      }
      if (!Array.isArray(service.dependencies)) {
        errors.push(`services[${index}].dependencies must be an array`);
      }
    });

    if (output.middleware.length < 3 || output.middleware.length > 8) {
      errors.push("middleware must have 3 to 8 items");
    }

    if (output.error_handling.length < 2 || output.error_handling.length > 6) {
      errors.push("error_handling must have 2 to 6 items");
    }

    if (!output.validation_strategy || output.validation_strategy.trim().length === 0) {
      errors.push("validation_strategy cannot be empty");
    }

    if (!output.authentication_flow || output.authentication_flow.trim().length === 0) {
      errors.push("authentication_flow cannot be empty");
    }

    if (output.business_logic_notes.length < 3 || output.business_logic_notes.length > 8) {
      errors.push("business_logic_notes must have 3 to 8 items");
    }

    if (errors.length > 0) {
      throw new Error(`Backend output validation failed:\n${errors.join("\n")}`);
    }
  }

  /**
   * Get the token estimate for this agent
   */
  getTokenEstimate(input: BackendInput): { input: number; output: number } {
    const inputLength =
      input.projectName.length +
      input.projectDescription.length +
      JSON.stringify(input.analyzerOutput).length +
      JSON.stringify(input.prdOutput).length +
      JSON.stringify(input.userStoriesOutput).length +
      JSON.stringify(input.architectureOutput).length +
      JSON.stringify(input.databaseOutput).length;
    const inputTokens = Math.ceil(inputLength / 4) + 1000;
    const outputTokens = 1500;

    return {
      input: inputTokens,
      output: outputTokens,
    };
  }
}

export const backendAgent = new BackendAgent();
