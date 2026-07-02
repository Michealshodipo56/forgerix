import type { AIProvider } from "../ai/types";
import type { ProjectContext } from "../pipeline/types";

export interface PromptGeneratorInput {
  projectName: string;
  projectDescription: string;
  analyzerOutput: any;
  architectureOutput: any;
  databaseOutput: any;
  backendOutput: any;
  frontendOutput: any;
  apiOutput: any;
}

export interface CodingPrompt {
  tool: string;
  purpose: string;
  prompt: string;
  context_instructions: string[];
  best_practices: string[];
}

export interface PromptGeneratorOutput {
  project_context_summary: string;
  coding_prompts: CodingPrompt[];
  general_instructions: string[];
  code_style_guidelines: string[];
  debugging_prompts: string[];
  optimization_prompts: string[];
}

export class PromptGeneratorAgent {
  private generatePrompt(input: PromptGeneratorInput): string {
    const analyzer = input.analyzerOutput || {};
    const architecture = input.architectureOutput || {};
    const database = input.databaseOutput || {};

    return `You are the AI CODING PROMPT GENERATOR AGENT.

Generate optimized prompts for AI coding assistants for: ${input.projectName}

Project Type: ${analyzer.project_type || "Unknown"}
Frontend: ${architecture.frontend?.framework || "Unknown"}
Backend: ${architecture.backend?.framework || "Unknown"}
Database: ${database.database_type || "Unknown"}

Return ONLY this JSON:
{
  "project_context_summary": "",
  "coding_prompts": [{ "tool": "", "purpose": "", "prompt": "", "context_instructions": [], "best_practices": [] }],
  "general_instructions": [],
  "code_style_guidelines": [],
  "debugging_prompts": [],
  "optimization_prompts": []
}

REQUIREMENTS:
- project_context_summary: 2-3 sentences about project and tech stack
- coding_prompts: 6-8 prompts for different tools (Cursor, Claude, GitHub Copilot, etc.)
- Each prompt: specific purpose, optimized prompt text, 3-4 context instructions, 3-4 best practices
- general_instructions: 5-7 general AI coding guidelines
- code_style_guidelines: 4-6 style rules specific to the tech stack
- debugging_prompts: 4-6 debugging-specific prompts
- optimization_prompts: 4-6 performance optimization prompts

PROMPT TOOLS TO COVER:
- Cursor IDE
- Claude/ChatGPT
- GitHub Copilot
- VS Code extensions
- Terminal/CLI assistants
- Code review prompts

Each prompt should be:
- Specific to the project's tech stack
- Actionable and clear
- Include relevant context
- Follow best practices for AI prompt engineering`;
  }

  async execute(aiProvider: AIProvider, input: PromptGeneratorInput, context?: ProjectContext): Promise<PromptGeneratorOutput> {
    const prompt = this.generatePrompt(input);
    const response = await aiProvider.generate([
      { role: "system", content: "You are an AI prompt engineering specialist. Create optimized prompts for coding assistants. Return only JSON." },
      { role: "user", content: prompt },
    ], { model: context?.aiModel, temperature: 0.7, maxTokens: 4000, responseFormat: "json" });

    const output = this.parseOutput(response.content);
    this.validateOutput(output);
    return output;
  }

  private parseOutput(content: string): PromptGeneratorOutput {
    try {
      let jsonText = content.trim();
      const codeBlockMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (codeBlockMatch?.[1]) jsonText = codeBlockMatch[1];
      const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
      if (jsonMatch?.[0]) jsonText = jsonMatch[0];
      const parsed = JSON.parse(jsonText);

      return {
        project_context_summary: parsed.project_context_summary || "",
        coding_prompts: Array.isArray(parsed.coding_prompts) ? parsed.coding_prompts : [],
        general_instructions: Array.isArray(parsed.general_instructions) ? parsed.general_instructions : [],
        code_style_guidelines: Array.isArray(parsed.code_style_guidelines) ? parsed.code_style_guidelines : [],
        debugging_prompts: Array.isArray(parsed.debugging_prompts) ? parsed.debugging_prompts : [],
        optimization_prompts: Array.isArray(parsed.optimization_prompts) ? parsed.optimization_prompts : [],
      };
    } catch (error) {
      throw new Error(`Failed to parse PromptGenerator output: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  private validateOutput(output: PromptGeneratorOutput): void {
    const errors: string[] = [];

    if (!output.project_context_summary) {
      errors.push("project_context_summary cannot be empty");
    }

    // Validate coding prompts
    if (output.coding_prompts.length < 6 || output.coding_prompts.length > 8) {
      errors.push("coding_prompts must have 6-8 items");
    }

    output.coding_prompts.forEach((prompt, i) => {
      if (!prompt.tool) errors.push(`coding_prompts[${i}].tool cannot be empty`);
      if (!prompt.purpose) errors.push(`coding_prompts[${i}].purpose cannot be empty`);
      if (!prompt.prompt) errors.push(`coding_prompts[${i}].prompt cannot be empty`);
      if (prompt.context_instructions.length < 3 || prompt.context_instructions.length > 4) {
        errors.push(`coding_prompts[${i}].context_instructions must have 3-4 items`);
      }
      if (prompt.best_practices.length < 3 || prompt.best_practices.length > 4) {
        errors.push(`coding_prompts[${i}].best_practices must have 3-4 items`);
      }
    });

    // Validate arrays
    if (output.general_instructions.length < 5 || output.general_instructions.length > 7) {
      errors.push("general_instructions must have 5-7 items");
    }
    if (output.code_style_guidelines.length < 4 || output.code_style_guidelines.length > 6) {
      errors.push("code_style_guidelines must have 4-6 items");
    }
    if (output.debugging_prompts.length < 4 || output.debugging_prompts.length > 6) {
      errors.push("debugging_prompts must have 4-6 items");
    }
    if (output.optimization_prompts.length < 4 || output.optimization_prompts.length > 6) {
      errors.push("optimization_prompts must have 4-6 items");
    }

    if (errors.length > 0) {
      throw new Error(`PromptGenerator output validation failed:\n${errors.join("\n")}`);
    }
  }

  getTokenEstimate(_input: PromptGeneratorInput): { input: number; output: number } {
    return { input: 2500, output: 2500 };
  }
}

export const promptGeneratorAgent = new PromptGeneratorAgent();