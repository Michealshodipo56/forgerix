import type { AIProvider } from "../ai/types";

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

const NAMING_RULES = `Suggest distinctive, pronounceable brand names grounded in the user's brief. Prefer short names and vary the underlying concepts; don't glue together the brief or rely on generic Hub, Flow, App, or AI suffixes. Keep each rationale to one short sentence. Do not suggest availability, prices or trademarks. The app constructs domains and checks registry availability independently.`;

function buildOutputContract(candidateCount: number): string {
  return `Return only a JSON object in this shape, with up to ${candidateCount} distinct names, best first: {"candidates":[{"name":"Example","style":"Compound","rationale":"One short sentence."}]}. Do not include domains or extra keys.`;
}

export class UnusableNamingOutputError extends Error {
  constructor() {
    super("The model did not return usable name suggestions.");
    this.name = "UnusableNamingOutputError";
  }
}

function isRecoverableOutputError(error: unknown): boolean {
  return error instanceof UnusableNamingOutputError ||
    (error instanceof Error &&
      /empty (?:model )?response|output was truncated|response_format.*(?:unsupported|not supported)|(?:unsupported|not supported).*response_format/i.test(error.message));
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
    const requested = clampCandidateCount(input.candidateCount);
    let first: NameCandidate[] = [];
    try {
      const output = await this.generateOnce(aiProvider, input, aiModel, false);
      if (output.candidates.length >= Math.min(3, requested)) return output;
      first = output.candidates;
    } catch (error) {
      if (!isRecoverableOutputError(error)) throw error;
    }

    // Some OpenAI-compatible models accept JSON instructions but return empty
    // output in JSON mode. Retry only output failures, on the same chosen model
    // and provider, with fewer candidates and no structured-response flag.
    try {
      const retry = await this.generateOnce(
        aiProvider,
        { ...input, candidateCount: Math.min(requested, 6) },
        aiModel,
        true,
      );
      const combined = [...first, ...retry.candidates];
      const seen = new Set<string>();
      const candidates = combined.filter(({ name }) => {
        const key = name.toLowerCase().replace(/[^a-z0-9]/g, "");
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      }).slice(0, requested);
      if (candidates.length) return { candidates };
    } catch (error) {
      if (first.length) return { candidates: first };
      if (!isRecoverableOutputError(error)) throw error;
    }
    throw new UnusableNamingOutputError();
  }

  private async generateOnce(
    aiProvider: AIProvider,
    input: NamingInput,
    aiModel: string | undefined,
    retry: boolean,
  ): Promise<NamingOutput> {
    const candidateCount = clampCandidateCount(input.candidateCount);
    const response = await aiProvider.generate(
      [
        { role: "system", content: NAMING_RULES },
        { role: "user", content: buildUserPrompt(input) },
      ],
      {
        model: aiModel,
        temperature: retry ? 0.55 : RANDOMNESS_TEMPERATURE[input.randomness || "Medium"],
        maxTokens: Math.max(3_200, 1_600 + candidateCount * 180),
        responseFormat: retry ? "text" : "json",
      },
    );

    return { candidates: this.parseOutput(response.content, input.idea).slice(0, candidateCount) };
  }

  private parseOutput(content: string, idea: string): NameCandidate[] {
    let jsonText = content.trim();
    const fenced = jsonText.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
    if (fenced?.[1]) jsonText = fenced[1];
    const jsonObject = jsonText.match(/\{[\s\S]*\}/);
    if (jsonObject?.[0]) jsonText = jsonObject[0];

    let parsed: unknown;
    try {
      parsed = JSON.parse(jsonText) as unknown;
    } catch {
      throw new UnusableNamingOutputError();
    }
    if (!parsed || typeof parsed !== "object" || !("candidates" in parsed)) {
      throw new UnusableNamingOutputError();
    }

    // The model decides the name. Only the app decides which domains to check.
    const records = Array.isArray(parsed.candidates) ? (parsed.candidates as unknown[]) : [];
    const seen = new Set<string>();
    return polishCandidates(
      records.flatMap((entry) => {
        if (!entry || typeof entry !== "object" || !("name" in entry)) return [];
        return [{ ...entry, domains: undefined }];
      }),
      idea,
    ).filter(({ domains }) => {
      const key = domains[0];
      if (!key || seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  getTokenEstimate(input: NamingInput): { input: number; output: number } {
    const candidateCount = clampCandidateCount(input.candidateCount);
    return { input: Math.ceil(input.idea.length / 4) + 400, output: 900 + candidateCount * 150 };
  }
}

export const namingAgent = new NamingAgent();
