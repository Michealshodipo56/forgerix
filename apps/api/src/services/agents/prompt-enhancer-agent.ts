import type { AIProvider } from "../ai/types";

import { loadAgentPrompt } from "./load-agent-prompt";

export type EnhancementLevel = "Standard" | "Detailed" | "Advanced";

export interface PromptEnhancerInput {
  rawPrompt: string;
  level: EnhancementLevel;
  /** 0-100. Bucketed into Low/Medium/High per the Prompt Enhancer's creativity rules. */
  creativity: number;
  /** The AI model the enhanced prompt is ultimately intended to be run on. */
  targetModel: string;
}

export interface PromptEnhancerOutput {
  enhancedPrompt: string;
  qualityScore: number;
  improvementsApplied: string[];
  assumptions: string[];
}

const IMPROVEMENT_LABELS = [
  "Clarified intent",
  "Added context",
  "Structured output",
  "Improved clarity",
  "Added constraints",
  "Defined output format",
  "Resolved contradictions",
  "Optimized for target model",
  "Preserved technical requirements",
] as const;

/**
 * Loads the Prompt Enhancer's rules from AgentPrompt/Prompt_Enhancer.md. Falls
 * back to a condensed inline version (same core rules) if the file isn't
 * reachable in this deployment.
 */
function loadSystemPromptRule(): string {
  const fromFile = loadAgentPrompt("Prompt_Enhancer");
  if (fromFile?.trim()) {
    return fromFile.trim();
  }

  return `You are PromptForge's AI Prompt Enhancer. Transform a user's rough, incomplete, or poorly structured prompt into a clear, precise, actionable, high-quality prompt another AI model can execute reliably.

Preserve the user's original objective, explicitly stated requirements, names, technologies, numbers, formats, styles, constraints, and exclusions. Never replace their idea with your own, add unrelated features, change the requested stack/language, or invent facts. Improve wording, structure, specificity, and expected output without changing the requested task. Match enhancement depth to the level requested (Standard/Detailed/Advanced) and never add generic filler like "make it professional" or "use best practices" unless converted into something actionable. Return only the enhanced prompt, copy-ready, with no preamble or commentary.`;
}

function creativityBand(creativity: number): "Low" | "Medium" | "High" {
  if (creativity <= 33) return "Low";
  if (creativity <= 66) return "Medium";
  return "High";
}

function buildOutputContract(): string {
  return `---
APPLICATION OUTPUT CONTRACT

You are being called programmatically by the PromptForge web application, which explicitly requests structured metadata alongside the enhanced prompt (this is the exception referenced in your own rules for when metadata may accompany the output).

Respond with STRICT JSON only — no markdown code fences, no preamble, no text outside the JSON object — matching exactly this shape:

{
  "enhanced_prompt": "<the final, copy-ready enhanced prompt text, following every rule above>",
  "quality_score": <integer 0-100 reflecting the clarity, specificity, structure, and completeness of the ENHANCED prompt>,
  "improvements_applied": ["<3-6 short labels, chosen only from: ${IMPROVEMENT_LABELS.join(", ")}>"],
  "assumptions": ["<short factual assumption you had to state inside the enhanced prompt, if any — [] if none>"]
}

"enhanced_prompt" must contain ONLY the enhanced prompt itself — no headings like "Enhanced Prompt:", no explanations, no grading language.`;
}

function buildUserPrompt(input: PromptEnhancerInput): string {
  return `ORIGINAL PROMPT (verbatim, preserve intent exactly):
"""
${input.rawPrompt.trim()}
"""

ENHANCEMENT LEVEL: ${input.level}
CREATIVITY: ${input.creativity}% (${creativityBand(input.creativity)})
TARGET MODEL: ${input.targetModel || "general-purpose AI model"}

${buildOutputContract()}`;
}

export class PromptEnhancerAgent {
  async execute(
    aiProvider: AIProvider,
    input: PromptEnhancerInput,
    aiModel?: string,
  ): Promise<PromptEnhancerOutput> {
    const response = await aiProvider.generate(
      [
        { role: "system", content: loadSystemPromptRule() },
        { role: "user", content: buildUserPrompt(input) },
      ],
      {
        model: aiModel,
        temperature: 0.3 + (input.creativity / 100) * 0.6,
        maxTokens: 2200,
        responseFormat: "json",
      },
    );

    const output = this.parseOutput(response.content);
    this.validateOutput(output);
    return output;
  }

  private parseOutput(content: string): PromptEnhancerOutput {
    let jsonText = content.trim();
    const codeBlockMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (codeBlockMatch?.[1]) jsonText = codeBlockMatch[1];
    const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
    if (jsonMatch?.[0]) jsonText = jsonMatch[0];

    let parsed;
    try {
      parsed = JSON.parse(jsonText);
    } catch (error) {
      throw new Error(
        `Failed to parse Prompt Enhancer output: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }

    const rawScore = Number(parsed.quality_score);

    return {
      enhancedPrompt:
        typeof parsed.enhanced_prompt === "string" ? parsed.enhanced_prompt.trim() : "",
      qualityScore: Number.isFinite(rawScore) ? Math.max(0, Math.min(100, Math.round(rawScore))) : 0,
      improvementsApplied: Array.isArray(parsed.improvements_applied)
        ? parsed.improvements_applied.filter((x): x is string => typeof x === "string").slice(0, 6)
        : [],
      assumptions: Array.isArray(parsed.assumptions)
        ? parsed.assumptions.filter((x): x is string => typeof x === "string")
        : [],
    };
  }

  private validateOutput(output: PromptEnhancerOutput): void {
    if (!output.enhancedPrompt || output.enhancedPrompt.length < 10) {
      throw new Error("Prompt Enhancer output validation failed: enhanced_prompt is missing or too short");
    }
  }

  getTokenEstimate(input: PromptEnhancerInput): { input: number; output: number } {
    const inputTokens = Math.ceil(input.rawPrompt.length / 4) + 400;
    return { input: inputTokens, output: 1200 };
  }
}

export const promptEnhancerAgent = new PromptEnhancerAgent();
