import type { AIProvider } from "../ai/types";
import type { ProjectContext } from "../pipeline/types";
import type { AnalyzerOutput } from "./analyzer-agent";
import type { PRDOutput } from "./prd-agent";
import type { UserStoriesOutput } from "./user-stories-agent";
import type { ArchitectureOutput } from "./architecture-agent";
import type { DatabaseOutput } from "./database-agent";

export interface BackendInput {
  projectName: string;
  projectDescription: string;
  analyzerOutput: AnalyzerOutput;
  prdOutput: PRDOutput;
  architectureOutput: ArchitectureOutput;
  databaseOutput: DatabaseOutput;
  userStoriesOutput: UserStoriesOutput;
}

export interface BackendService {
  name: string;
  responsibility: string;
  endpoints: string[];
  dependencies: string[];
}

export interface BackendOutput {
  services: BackendService[];
  middleware: string[];
  error_handling: string[];
  validation_strategy: string;
  authentication_flow: string;
  business_logic_notes: string[];
}

export class BackendAgent {
  private generatePrompt(input: BackendInput): string {
    return `You are the BACKEND AGENT.

Design a backend architecture for ${input.projectName}.
Project description: ${input.projectDescription}
Database type: ${input.databaseOutput.database_type}

Return ONLY JSON with this structure:
{
  "services": [{ "name": "", "responsibility": "", "endpoints": [], "dependencies": [] }],
  "middleware": [],
  "error_handling": [],
  "validation_strategy": "",
  "authentication_flow": "",
  "business_logic_notes": []
}`;
  }

  async execute(aiProvider: AIProvider, input: BackendInput, context?: ProjectContext): Promise<BackendOutput> {
    const response = await aiProvider.generate(
      [
        { role: "system", content: "You are a backend architect. Return only JSON." },
        { role: "user", content: this.generatePrompt(input) },
      ],
      { model: context?.aiModel, temperature: 0.7, maxTokens: 3000, responseFormat: "json" }
    );

    return this.parseOutput(response.content);
  }

  private parseOutput(content: string): BackendOutput {
    try {
      let jsonText = content.trim();
      const codeBlockMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (codeBlockMatch?.[1]) jsonText = codeBlockMatch[1];
      const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
      if (jsonMatch?.[0]) jsonText = jsonMatch[0];
      const parsed = JSON.parse(jsonText);

      return {
        services: Array.isArray(parsed.services) ? parsed.services : [],
        middleware: Array.isArray(parsed.middleware) ? parsed.middleware : [],
        error_handling: Array.isArray(parsed.error_handling) ? parsed.error_handling : [],
        validation_strategy: parsed.validation_strategy || "",
        authentication_flow: parsed.authentication_flow || "",
        business_logic_notes: Array.isArray(parsed.business_logic_notes) ? parsed.business_logic_notes : [],
      };
    } catch (error) {
      throw new Error(`Failed to parse backend output: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  getTokenEstimate(_input: BackendInput): { input: number; output: number } {
    return { input: 2000, output: 1500 };
  }
}

export const backendAgent = new BackendAgent();
