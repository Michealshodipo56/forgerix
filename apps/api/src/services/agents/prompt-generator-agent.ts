import type { AIProvider } from "../ai/types";
import type { ProjectContext } from "../pipeline/types";
import { reviewPlanEvidence } from "./planning-evidence";

import {
  CURSOR_BLUEPRINT_SECTIONS,
  PLANNER_CRAFT_RULES,
  SHARED_JSON_SYSTEM_RULE,
} from "./shared-agent-rules";

export interface PromptGeneratorInput {
  projectName: string;
  projectDescription: string;
  analyzerOutput: any;
  architectureOutput: any;
  databaseOutput: any;
  backendOutput: any;
  frontendOutput: any;
  apiOutput: any;
  prdOutput?: any;
  securityOutput?: any;
  scalabilityOutput?: any;
  testingOutput?: any;
  devopsOutput?: any;
}

export interface CodingPrompt {
  tool: string;
  purpose: string;
  prompt: string;
  context_instructions: string[];
  best_practices: string[];
}

/**
 * Cursor-first handoff — Ted blueprint structure + supporting prompt catalog.
 */
export interface PromptGeneratorOutput {
  project_context_summary: string;
  /** Paste-ready Cursor/Claude execution blueprint (markdown) */
  cursor_blueprint: string;
  /** Short system/rules block for .cursorrules or Cursor project rules */
  cursor_rules: string;
  coding_prompts: CodingPrompt[];
  general_instructions: string[];
  code_style_guidelines: string[];
  debugging_prompts: string[];
  optimization_prompts: string[];
}

/** Only static schema checks, never arbitrary model-generated text. */
export class PromptGeneratorFormatError extends Error {
  constructor(readonly violations: string[]) {
    super(`PromptGenerator output validation failed: ${violations.join("; ")}`);
  }
}

export class PromptGeneratorAgent {
  private generatePrompt(input: PromptGeneratorInput): string {
    const analyzer = input.analyzerOutput || {};
    const architecture = input.architectureOutput || {};
    const database = input.databaseOutput || {};
    const prd = input.prdOutput || {};
    const security = input.securityOutput || {};

    const goals = Array.isArray(prd.goals) ? prd.goals.slice(0, 5) : [];
    const outOfScope = Array.isArray(prd.out_of_scope)
      ? prd.out_of_scope.slice(0, 5)
      : [];
    const threats = Array.isArray(security.threat_model)
      ? security.threat_model.slice(0, 3)
      : [];

    return `You are the CURSOR HANDOFF + PROMPT GENERATOR AGENT.

Your primary job: produce a paste-ready execution blueprint for Cursor (and similar coding agents), using the Ted/Entity handoff structure. Secondary: a small catalog of supporting prompts.

PROJECT:
Name: ${input.projectName}
Description: ${input.projectDescription}

ANALYSIS:
Type: ${analyzer.project_type || "Unknown"}
Complexity: ${analyzer.complexity || "Unknown"}

STACK:
Frontend: ${architecture.frontend?.framework || "Unknown"}
Backend: ${architecture.backend?.framework || "Unknown"}
Database: ${database.database_type || database.database?.primary || "Unknown"}
Auth: ${architecture.auth?.strategy || "Unknown"}

PRD GOALS:
${goals.length ? goals.map((g: string, i: number) => `${i + 1}. ${g}`).join("\n") : "(none)"}

NON-GOALS:
${outOfScope.length ? outOfScope.map((g: string, i: number) => `${i + 1}. ${g}`).join("\n") : "(none)"}

COMPLETE SECURITY REVIEW (if available):
${security.rawMarkdown || "No Markdown review supplied; use structured findings below."}

SCALABILITY, TESTING, AND DELIVERY PLANS:
${JSON.stringify(reviewPlanEvidence({ scalability: input.scalabilityOutput, testing: input.testingOutput, devops: input.devopsOutput }))}
Preserve their constraints, release gates, and deferred or paused automation. Describe verification as work to perform, not as completed evidence.

TOP SECURITY CONCERNS:
${
  threats.length
    ? threats
        .map(
          (t: any, i: number) =>
            `${i + 1}. [${t.severity || "?"}] ${t.threat || t} → ${t.mitigation || ""}`,
        )
        .join("\n")
    : "(none)"
}

${PLANNER_CRAFT_RULES}

${CURSOR_BLUEPRINT_SECTIONS}

Return ONLY this JSON:
{
  "project_context_summary": "",
  "cursor_blueprint": "",
  "cursor_rules": "",
  "coding_prompts": [{ "tool": "", "purpose": "", "prompt": "", "context_instructions": [], "best_practices": [] }],
  "general_instructions": [],
  "code_style_guidelines": [],
  "debugging_prompts": [],
  "optimization_prompts": []
}

REQUIREMENTS:
- project_context_summary: 2-3 sentences (stack + what ships)
- cursor_blueprint: FULL markdown string with ALL required sections above. No preamble outside the markdown. Terse. No production code dumps — interfaces/pseudocode OK. Plan steps atomic (≤ ~2h). Verification demands evidence.
- cursor_rules: 8–20 short bullet rules (plain text, one rule per line) for Cursor project rules — stack, style, security, testing, do-nots
- coding_prompts: exactly 4 items covering Cursor IDE, Claude/ChatGPT, GitHub Copilot, Code Review — each with 3 context_instructions and 3 best_practices
- general_instructions: 5 items
- code_style_guidelines: 4 items specific to this stack
- debugging_prompts: 4 items
- optimization_prompts: 4 items

Handoff line in cursor_blueprint must target Cursor.`;
  }

  async execute(
    aiProvider: AIProvider,
    input: PromptGeneratorInput,
    context?: ProjectContext,
  ): Promise<PromptGeneratorOutput> {
    const prompt = this.generatePrompt(input);
    const response = await aiProvider.generate(
      [
        {
          role: "system",
          content: `You are an AI prompt engineering specialist focused on Cursor-ready architectural handoffs. ${SHARED_JSON_SYSTEM_RULE}`,
        },
        { role: "user", content: prompt },
      ],
      {
        model: context?.aiModel,
        temperature: 0.55,
        maxTokens: 8192,
        responseFormat: "json",
      },
    );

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
        cursor_blueprint: parsed.cursor_blueprint || "",
        cursor_rules: parsed.cursor_rules || "",
        coding_prompts: Array.isArray(parsed.coding_prompts)
          ? parsed.coding_prompts
          : [],
        general_instructions: Array.isArray(parsed.general_instructions)
          ? parsed.general_instructions
          : [],
        code_style_guidelines: Array.isArray(parsed.code_style_guidelines)
          ? parsed.code_style_guidelines
          : [],
        debugging_prompts: Array.isArray(parsed.debugging_prompts)
          ? parsed.debugging_prompts
          : [],
        optimization_prompts: Array.isArray(parsed.optimization_prompts)
          ? parsed.optimization_prompts
          : [],
      };
    } catch {
      throw new PromptGeneratorFormatError(["Return one complete valid JSON object; escape embedded Markdown strings and newline characters"]);
    }
  }

  private validateOutput(output: PromptGeneratorOutput): void {
    const errors: string[] = [];

    if (!output.project_context_summary) {
      errors.push("project_context_summary cannot be empty");
    }
    if (!output.cursor_blueprint || output.cursor_blueprint.length < 80) {
      errors.push("cursor_blueprint must be a substantial markdown handoff");
    } else {
      const required = [
        "## Objective",
        "## Context",
        "## Constraints",
        "## Acceptance Criteria",
        "## Files & Interfaces",
        "## Plan",
        "## Verification",
        "## Handoff",
      ];
      for (const section of required) {
        if (!output.cursor_blueprint.includes(section)) {
          errors.push(`cursor_blueprint missing section: ${section}`);
        }
      }
    }
    if (!output.cursor_rules) {
      errors.push("cursor_rules cannot be empty");
    }

    if (output.coding_prompts.length < 4 || output.coding_prompts.length > 6) {
      errors.push("coding_prompts must have 4-6 items");
    }

    output.coding_prompts.forEach((prompt, i) => {
      if (!prompt.tool) errors.push(`coding_prompts[${i}].tool cannot be empty`);
      if (!prompt.purpose)
        errors.push(`coding_prompts[${i}].purpose cannot be empty`);
      if (!prompt.prompt)
        errors.push(`coding_prompts[${i}].prompt cannot be empty`);
      if (
        !Array.isArray(prompt.context_instructions) ||
        prompt.context_instructions.length < 3
      ) {
        errors.push(
          `coding_prompts[${i}].context_instructions must have at least 3 items`,
        );
      }
      if (
        !Array.isArray(prompt.best_practices) ||
        prompt.best_practices.length < 3
      ) {
        errors.push(
          `coding_prompts[${i}].best_practices must have at least 3 items`,
        );
      }
    });

    if (output.general_instructions.length < 4) {
      errors.push("general_instructions must have at least 4 items");
    }
    if (output.code_style_guidelines.length < 3) {
      errors.push("code_style_guidelines must have at least 3 items");
    }
    if (output.debugging_prompts.length < 3) {
      errors.push("debugging_prompts must have at least 3 items");
    }
    if (output.optimization_prompts.length < 3) {
      errors.push("optimization_prompts must have at least 3 items");
    }

    if (errors.length > 0) {
      throw new PromptGeneratorFormatError(errors);
    }
  }

  getTokenEstimate(_input: PromptGeneratorInput): {
    input: number;
    output: number;
  } {
    return { input: 3200, output: 3200 };
  }
}

export const promptGeneratorAgent = new PromptGeneratorAgent();
