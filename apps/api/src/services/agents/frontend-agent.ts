import type { AIProvider } from "../ai/types";
import type { ProjectContext } from "../pipeline/types";
import type { AnalyzerOutput } from "./analyzer-agent";
import type { PRDOutput } from "./prd-agent";
import type { UserStoriesOutput } from "./user-stories-agent";
import type { ArchitectureOutput } from "./architecture-agent";

export interface FrontendInput {
  projectName: string;
  projectDescription: string;
  analyzerOutput: AnalyzerOutput;
  prdOutput: PRDOutput;
  userStoriesOutput: UserStoriesOutput;
  architectureOutput: ArchitectureOutput;
  backendOutput?: any;
}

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

export interface FrontendOutput {
  pages: FrontendPage[];
  components: FrontendComponent[];
  state_management: string[];
  routing_strategy: string;
  styling_approach: string;
  performance_optimizations: string[];
}

export class FrontendAgent {
  private generatePrompt(input: FrontendInput): string {
    return `You are the FRONTEND AGENT.

Design a frontend architecture for ${input.projectName}.
Project description: ${input.projectDescription}

Return ONLY JSON with this structure:
{
  "pages": [{ "name": "", "route": "", "components": [], "purpose": "" }],
  "components": [{ "name": "", "type": "", "props": [] }],
  "state_management": [],
  "routing_strategy": "",
  "styling_approach": "",
  "performance_optimizations": []
}`;
  }

  async execute(aiProvider: AIProvider, input: FrontendInput, context?: ProjectContext): Promise<FrontendOutput> {
    const response = await aiProvider.generate(
      [
        { role: "system", content: "You are a frontend architect. Return only JSON." },
        { role: "user", content: this.generatePrompt(input) },
      ],
      { model: context?.aiModel, temperature: 0.7, maxTokens: 3000, responseFormat: "json" }
    );

    return this.parseOutput(response.content);
  }

  private parseOutput(content: string): FrontendOutput {
    try {
      let jsonText = content.trim();
      const codeBlockMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (codeBlockMatch?.[1]) jsonText = codeBlockMatch[1];
      const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
      if (jsonMatch?.[0]) jsonText = jsonMatch[0];
      const parsed = JSON.parse(jsonText);

      return {
        pages: Array.isArray(parsed.pages) ? parsed.pages : [],
        components: Array.isArray(parsed.components) ? parsed.components : [],
        state_management: Array.isArray(parsed.state_management) ? parsed.state_management : [],
        routing_strategy: parsed.routing_strategy || "",
        styling_approach: parsed.styling_approach || "",
        performance_optimizations: Array.isArray(parsed.performance_optimizations) ? parsed.performance_optimizations : [],
      };
    } catch (error) {
      throw new Error(`Failed to parse frontend output: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  getTokenEstimate(_input: FrontendInput): { input: number; output: number } {
    return { input: 2000, output: 1500 };
  }
}

export const frontendAgent = new FrontendAgent();
