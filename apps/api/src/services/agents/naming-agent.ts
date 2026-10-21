import type { AIProvider } from "../ai/types";

import { loadAgentPrompt } from "./load-agent-prompt";
import { polishCandidates } from "./name-quality";

export type NameStyle =
  | "Auto"
  | "Brandable"
  | "Evocative"
  | "Short phrase"
  | "Compound"
  | "Alternate spelling"
  | "Non-English"
  | "Real words";

export type Randomness = "Low" | "Medium" | "High";

export interface NamingInput {
  idea: string;
  category?: string;
  /** Namelix-style naming direction to bias generation toward. "Auto" (default) lets the agent choose freely. */
  style?: NameStyle;
  /** How direct vs. exploratory the candidates should be. Defaults to "Medium". */
  randomness?: Randomness;
  /** How many name candidates to return. Defaults to 8, clamped to 4-20. */
  candidateCount?: number;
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

const STYLE_GUIDANCE: Record<Exclude<NameStyle, "Auto">, string> = {
  Brandable:
    "Invented, distinctive brand-style names with no literal dictionary meaning, built to be owned outright as a trademark — like Google, Rolex, Kodak.",
  Evocative:
    "Names that evoke a feeling, energy, or association with the product without literally describing it — like RedBull, Forever21.",
  "Short phrase":
    "A short, memorable multi-word phrase used as the name — like Dollar Shave Club, Warby Parker.",
  Compound:
    "Two real words or word-fragments combined into one — like FedEx, Microsoft, Instagram.",
  "Alternate spelling":
    "A recognizable real word with a deliberately altered or simplified spelling — like Lyft, Fiverr, Flickr.",
  "Non-English":
    "A word or word-fragment borrowed from a non-English language, chosen for sound and relevant meaning — like Toyota, Audi, Sonos.",
  "Real words":
    "An existing, real dictionary word repurposed as a brand name — like Apple, Amazon, Shopify.",
};

const RANDOMNESS_GUIDANCE: Record<Randomness, string> = {
  Low: "Stay close and direct — the most obvious, tightly-relevant name ideas for this exact idea.",
  Medium: "Balanced — creative but still clearly grounded in the idea.",
  High: "Explore widely — more unexpected, varied creative leaps, while still staying grounded in the idea per your naming rules (never generic enough to fit any product).",
};

const RANDOMNESS_TEMPERATURE: Record<Randomness, number> = {
  Low: 0.5,
  Medium: 0.85,
  High: 1.15,
};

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

function buildOutputContract(candidateCount: number): string {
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
      "domains": ["example.com", "example.co", "example.io", "example.app"]
    }
  ]
}

Return exactly ${candidateCount} candidates, ordered strongest to weakest. Each candidate needs 3-4 domains for THAT name only (.com, .co, .io, .app).

The domain label must be the brand itself. Never concatenate the user's idea into a domain. Never return names or domains like "voice-firstassistant", "get[idea]", "try[idea]", or "[idea]app". If you cannot check live availability, still return the domain strings and omit status and price.`;
}

function clampCandidateCount(count: number | undefined): number {
  if (!count || !Number.isFinite(count)) return 8;
  return Math.max(4, Math.min(20, Math.round(count)));
}

function buildUserPrompt(input: NamingInput): string {
  const style = input.style && input.style !== "Auto" ? input.style : undefined;
  const randomness = input.randomness || "Medium";
  const candidateCount = clampCandidateCount(input.candidateCount);

  return `PROJECT IDEA (verbatim):
"""
${input.idea.trim()}
"""

${input.category ? `CATEGORY: ${input.category}\n\n` : ""}${
    style
      ? `REQUESTED NAMING STYLE: ${style}\n${STYLE_GUIDANCE[style]}\nBias your candidates toward this style — it does not have to be every single one, but it should clearly dominate the list.\n\n`
      : "REQUESTED NAMING STYLE: Auto — use your own judgment across multiple naming directions per your rules.\n\n"
  }CREATIVITY LEVEL: ${randomness}
${RANDOMNESS_GUIDANCE[randomness]}

${buildOutputContract(candidateCount)}`;
}

export class NamingAgent {
  async execute(
    aiProvider: AIProvider,
    input: NamingInput,
    aiModel?: string,
  ): Promise<NamingOutput> {
    const first = await this.generateOnce(aiProvider, input, aiModel);
    if (first.candidates.length >= 3) return first;

    try {
      const retry = await this.generateOnce(
        aiProvider,
        input,
        aiModel,
        "The previous names were rejected. They concatenated the idea or used get/try/app formulas. Return short coined or compound brand names only, each with its own .com .co .io .app domains.",
      );
      if (retry.candidates.length > 0) return retry;
    } catch (error) {
      if (first.candidates.length > 0) return first;
      throw error;
    }

    if (first.candidates.length > 0) return first;
    throw new Error("Naming Agent output validation failed: no brandable name candidates returned");
  }

  private async generateOnce(
    aiProvider: AIProvider,
    input: NamingInput,
    aiModel?: string,
    correction?: string,
  ): Promise<NamingOutput> {
    const candidateCount = clampCandidateCount(input.candidateCount);
    const response = await aiProvider.generate(
      [
        { role: "system", content: loadSystemPromptRule() },
        {
          role: "user",
          content: correction ? `${buildUserPrompt(input)}\n\nCORRECTION:\n${correction}` : buildUserPrompt(input),
        },
      ],
      {
        model: aiModel,
        temperature: RANDOMNESS_TEMPERATURE[input.randomness || "Medium"],
        maxTokens: 1400 + candidateCount * 180,
        responseFormat: "json",
      },
    );

    return this.parseOutput(response.content, input.idea);
  }

  private parseOutput(content: string, idea: string): NamingOutput {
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

    return { candidates: polishCandidates(parsed?.candidates, idea) };
  }

  getTokenEstimate(input: NamingInput): { input: number; output: number } {
    const candidateCount = clampCandidateCount(input.candidateCount);
    return { input: Math.ceil(input.idea.length / 4) + 400, output: 900 + candidateCount * 150 };
  }
}

export const namingAgent = new NamingAgent();
