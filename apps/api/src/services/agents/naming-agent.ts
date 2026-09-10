import type { AIProvider } from "../ai/types";

import { loadAgentPrompt } from "./load-agent-prompt";

export interface NamingInput {
  idea: string;
  category?: string;
}

export interface NameCandidate {
  name: string;
  style: string;
  rationale: string;
  /** Plain domain strings (e.g. "voltpath.com") — no availability/price claims. */
  domains: string[];
}

export interface NamingOutput {
  candidates: NameCandidate[];
}

/**
 * Loads the Domain & Name Discovery Agent's rules from
 * AgentPrompt/Domain_naming_agent_prompt.md. Falls back to a condensed
 * inline version (same core rules) if the file isn't reachable.
 */
function loadSystemPromptRule(): string {
  const fromFile = loadAgentPrompt("Domain_naming_agent_prompt");
  if (fromFile?.trim()) {
    return fromFile.trim();
  }

  return `You are PromptForge's Domain & Name Discovery Agent. Generate distinctive, brandable project name candidates grounded specifically in the user's idea — never generic startup-name-generator output, never dominated by suffixes like Hub/Flow/ly/ify/Labs/AI/App/Get_/My_. Use a mixture of naming styles (invented, compound, metaphorical, descriptive, abstract) and prefer short, pronounceable, one-word names under 12 characters where possible. For each strong candidate, propose a small set of realistic domain variations (prioritizing .com, .co, .io, .app) — plain domain strings only, since you have no live availability-lookup capability and must never fabricate availability or pricing. Return the strongest candidates first.`;
}

function buildOutputContract(): string {
  return `---
APPLICATION OUTPUT CONTRACT

You are being called programmatically by the PromptForge web application. This app has NO live domain-availability lookup capability, so per your own rules (never fabricate a lookup result) you must NOT include any availability or price field — domain candidates are plain strings only.

Respond with STRICT JSON only — no markdown code fences, no preamble, no text outside the JSON object — matching exactly this shape:

{
  "candidates": [
    {
      "name": "Example",
      "style": "Invented | Compound | Metaphorical | Descriptive | Abstract",
      "rationale": "One short sentence tied specifically to this project.",
      "domains": ["example.com", "example.io", "getexample.com"]
    }
  ]
}

Return 5-8 candidates, ordered strongest to weakest. Each candidate needs 3-5 domain strings, prioritizing .com, .co, .io, .app per your domain discovery rules.`;
}

function buildUserPrompt(input: NamingInput): string {
  return `PROJECT IDEA (verbatim):
"""
${input.idea.trim()}
"""

${input.category ? `CATEGORY: ${input.category}\n\n` : ""}${buildOutputContract()}`;
}

export class NamingAgent {
  async execute(
    aiProvider: AIProvider,
    input: NamingInput,
    aiModel?: string,
  ): Promise<NamingOutput> {
    const response = await aiProvider.generate(
      [
        { role: "system", content: loadSystemPromptRule() },
        { role: "user", content: buildUserPrompt(input) },
      ],
      {
        model: aiModel,
        temperature: 0.8,
        maxTokens: 1800,
        responseFormat: "json",
      },
    );

    const output = this.parseOutput(response.content);
    this.validateOutput(output);
    return output;
  }

  private parseOutput(content: string): NamingOutput {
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
        `Failed to parse Naming Agent output: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }

    const rawCandidates = Array.isArray(parsed?.candidates) ? parsed.candidates : [];

    const candidates: NameCandidate[] = rawCandidates
      .filter((c: unknown): c is Record<string, unknown> => !!c && typeof c === "object")
      .map((c: Record<string, unknown>) => ({
        name: typeof c.name === "string" ? c.name.trim() : "",
        style: typeof c.style === "string" ? c.style.trim() : "Descriptive",
        rationale: typeof c.rationale === "string" ? c.rationale.trim() : "",
        domains: Array.isArray(c.domains)
          ? c.domains.filter((d: unknown): d is string => typeof d === "string" && d.trim().length > 0)
          : [],
      }))
      .filter((c) => c.name.length > 0);

    return { candidates };
  }

  private validateOutput(output: NamingOutput): void {
    if (!output.candidates.length) {
      throw new Error("Naming Agent output validation failed: no name candidates returned");
    }
    if (!output.candidates.some((c) => c.domains.length > 0)) {
      throw new Error("Naming Agent output validation failed: no domain candidates returned");
    }
  }

  getTokenEstimate(input: NamingInput): { input: number; output: number } {
    return { input: Math.ceil(input.idea.length / 4) + 400, output: 900 };
  }
}

export const namingAgent = new NamingAgent();
