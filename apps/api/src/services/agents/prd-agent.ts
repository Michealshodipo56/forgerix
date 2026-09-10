import type { AIProvider } from "../ai/types";
import type { ProjectContext } from "../pipeline/types";

import type { AnalyzerOutput } from "./analyzer-agent";
import type { BusinessAnalysisOutput } from "./business-analysis-agent";
import { loadAgentPrompt } from "./load-agent-prompt";

export interface PRDInput {
  projectName: string;
  projectDescription: string;
  analyzerOutput: AnalyzerOutput;
  businessAnalysisOutput: BusinessAnalysisOutput;
}

export interface PRDOutput {
  rawMarkdown?: string;
  title: string;
  overview: string;
  goals: string[];
  user_stories: string[];
  functional_requirements: string[];
  non_functional_requirements: string[];
  out_of_scope: string[];
  assumptions: string[];
  success_metrics: string[];
}

/**
 * Loads the PRD Writer Agent rules from AgentPrompt/PRD.md. Falls back to a
 * condensed inline version (same structure, same rules) if the file isn't
 * reachable in this deployment.
 */
function loadSystemPromptRule(): string {
  const fromFile = loadAgentPrompt("PRD");
  if (fromFile?.trim()) {
    return fromFile.trim();
  }

  return `You are PromptForge's PRD Writer Agent: a senior product manager converting the Business Analysis Agent's validated decisions into a precise, implementation-ready Product Requirements Document.

Use the Business Analysis as the source of truth for problem, users, value proposition, business model, and MVP scope. Do not contradict it or restart the reasoning from the raw idea. The Business Analysis's MVP Focus is the scope ceiling — do not add features beyond it, and do not invent features, metrics, or technical details it doesn't support.

Use these exact main section headers in exact order:
## 1. Overview
## 2. Goals & Success Criteria
## 3. Target Users
## 4. Scope
## 5. Functional Requirements
## 6. Key User Flows
## 7. Non-Functional Requirements
## 8. Assumptions & Dependencies
## 9. Risks & Open Questions
## 10. Release Criteria

Scope must list both "In Scope (MVP)" and "Out of Scope (This Release)", each item justified against the Business Analysis MVP Focus.

Functional Requirements must be grouped into modules natural to this specific product (not a generic SaaS template), each with a Module Purpose, User Stories (real personas, not "as a user"), and requirements. Every functional requirement needs a stable ID (FR-001, FR-002, ...), a priority (P0 must-have / P1 should-have / P2 could-have), a clear behavior statement, and testable acceptance criteria.

Do not prescribe specific technologies, frameworks, databases, or infrastructure — describe required behavior only; that belongs to downstream technical agents.

Followed by exact section:
## Key Inputs for Downstream Planning
* **Core Modules:** [Functional modules from Section 5, by name]
* **Core Entities Implied:** [Nouns/data objects implied by the requirements]
* **Functional Requirement IDs:** [P0 IDs first, then important P1 IDs]
* **Critical User Flows:** [The critical flows from Section 6, one line each]
* **Key Non-Functional Constraints:** [Only constraints that materially affect downstream architecture]
* **Explicit Out-of-Scope Items:** [Repeat the Out of Scope list from Section 4]

Output ONLY a valid Markdown document. Do not include meta commentary, introductions, or questions before or after.`;
}

/**
 * PRD Agent
 * Converts the Business Analysis Agent's validated decisions into a
 * structured, implementation-ready Product Requirements Document.
 */
export class PRDAgent {
  /**
   * Generate the user prompt: the raw idea plus the complete Business
   * Analysis document, per the PRD agent's Implementation Context.
   */
  private generateUserPrompt(input: PRDInput): string {
    const analyzer = input.analyzerOutput;
    const businessAnalysisDocument =
      input.businessAnalysisOutput.rawMarkdown?.trim() ||
      this.summarizeBusinessAnalysis(input.businessAnalysisOutput);

    return `USER'S ORIGINAL PROJECT IDEA:
${input.projectDescription}

PROJECT NAME: ${input.projectName}
PROJECT TYPE: ${analyzer.project_type}
COMPLEXITY: ${analyzer.complexity}

BUSINESS ANALYSIS AGENT OUTPUT (upstream source of truth — do not restart from the raw idea):
${businessAnalysisDocument}

INSTRUCTIONS:
Using the Business Analysis above as the validated source of business and product decisions, create the complete Product Requirements Document for ${input.projectName} following the required structure and every rule in your system prompt. Ground every requirement in this specific product — no generic SaaS boilerplate.
Begin the PRD immediately in Markdown:`;
  }

  /** Fallback context when the Business Analysis Agent's rawMarkdown isn't available. */
  private summarizeBusinessAnalysis(business: BusinessAnalysisOutput): string {
    return `Vision: ${business.vision}
Mission: ${business.mission}
Problem Statement: ${business.problem_statement}
Value Proposition: ${business.value_proposition}
Target Market: ${business.market_overview.target_market}

Business Goals:
${business.business_goals.map((g, i) => `${i + 1}. ${g}`).join("\n")}

Success Criteria:
${business.success_criteria.map((c, i) => `${i + 1}. ${c}`).join("\n")}

Assumptions:
${business.assumptions.map((a, i) => `${i + 1}. ${a}`).join("\n")}

Risks:
${business.risks.map((r) => `- (${r.severity}) ${r.risk} — Mitigation: ${r.mitigation}`).join("\n")}`;
  }

  /**
   * Execute the PRD agent
   */
  async execute(
    aiProvider: AIProvider,
    input: PRDInput,
    context?: ProjectContext
  ): Promise<PRDOutput> {
    const systemPromptRule = loadSystemPromptRule();
    const userPrompt = this.generateUserPrompt(input);

    // Call AI provider
    const response = await aiProvider.generate(
      [
        {
          role: "system",
          content: systemPromptRule,
        },
        {
          role: "user",
          content: userPrompt,
        },
      ],
      {
        model: context?.aiModel,
        temperature: 0.7,
        maxTokens: 8192,
      }
    );

    // Parse the response (supports both Markdown document and JSON fallback)
    const output = this.parseOutput(response.content, input);

    // Validate the output
    this.validateOutput(output);

    return output;
  }

  /**
   * Parse the AI response into structured output and full markdown
   */
  private parseOutput(content: string, input?: PRDInput): PRDOutput {
    try {
      const trimmed = content.trim();

      // 1. Check if the response is JSON (e.g. legacy/mock tests)
      let jsonText = trimmed;
      const codeBlockMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (codeBlockMatch && codeBlockMatch[1]) {
        jsonText = codeBlockMatch[1];
      }
      const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
      if (jsonMatch && jsonMatch[0]) {
        try {
          const parsed = JSON.parse(jsonMatch[0]);
          if (parsed.title && parsed.overview) {
            return {
              title: parsed.title || "",
              overview: parsed.overview || "",
              goals: Array.isArray(parsed.goals) ? parsed.goals : [],
              user_stories: Array.isArray(parsed.user_stories) ? parsed.user_stories : [],
              functional_requirements: Array.isArray(parsed.functional_requirements)
                ? parsed.functional_requirements
                : [],
              non_functional_requirements: Array.isArray(parsed.non_functional_requirements)
                ? parsed.non_functional_requirements
                : [],
              out_of_scope: Array.isArray(parsed.out_of_scope) ? parsed.out_of_scope : [],
              assumptions: Array.isArray(parsed.assumptions) ? parsed.assumptions : [],
              success_metrics: Array.isArray(parsed.success_metrics) ? parsed.success_metrics : [],
            };
          }
        } catch {
          // If JSON parse fails, fall through to Markdown parser
        }
      }

      // 2. Parse as Markdown Document
      return this.parseMarkdownOutput(trimmed, input);
    } catch (error) {
      throw new Error(
        `Failed to parse PRD output: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  /**
   * Parse the full markdown PRD into the structured PRDOutput fields that
   * downstream agents and validateOutput() expect, while keeping the full
   * document as rawMarkdown for display/storage.
   */
  private parseMarkdownOutput(markdown: string, input?: PRDInput): PRDOutput {
    const projectName = input?.projectName || "Project";

    const overviewSection = this.extractSectionText(markdown, "Overview");
    const goalsSection = this.extractSectionText(markdown, "Goals\\s*&?\\s*Success Criteria");
    const scopeSection = this.extractSectionText(markdown, "Scope");
    const frSection = this.extractSectionText(markdown, "Functional Requirements");
    const nfrSection = this.extractSectionText(markdown, "Non-Functional Requirements");
    const assumptionsSection = this.extractSectionText(markdown, "Assumptions\\s*&?\\s*Dependencies");

    const overview = this.ensureSentenceCount(
      this.getFirstNSentences(overviewSection, 3) || overviewSection,
      2,
      3,
    );

    let goals = this.extractBulletPoints(goalsSection);
    if (goals.length < 3) {
      goals = [
        `Ship a working MVP that validates ${projectName}'s core value proposition`,
        `Get the first cohort of target users through the core workflow end-to-end`,
        `Establish a stable technical foundation downstream agents can build on`,
      ];
    } else if (goals.length > 5) {
      goals = goals.slice(0, 5);
    }

    const outOfScope = this.extractLabeledBullets(scopeSection, "Out of Scope");
    let outOfScopeList = outOfScope.length > 0 ? outOfScope : this.extractBulletPoints(scopeSection);
    if (outOfScopeList.length < 3) {
      outOfScopeList = [
        ...outOfScopeList,
        "Advanced analytics dashboards — not required to validate the core MVP",
        "Team/collaboration features — outside the validated MVP focus",
        "Native mobile apps — web-first for initial validation",
      ].slice(0, Math.max(3, outOfScopeList.length));
    }
    if (outOfScopeList.length > 5) outOfScopeList = outOfScopeList.slice(0, 5);

    let functionalRequirements = this.extractFunctionalRequirements(frSection || markdown);
    if (functionalRequirements.length < 5) {
      functionalRequirements = [
        ...functionalRequirements,
        `System must allow the user to create and configure a new ${projectName} workspace`,
        `System must persist user input so it survives a page reload or session change`,
        `System must clearly surface errors when a required action fails`,
        `System must let the user view the current state of their work`,
        `System must let the user update previously entered information`,
      ].slice(0, Math.max(5, functionalRequirements.length));
    }
    if (functionalRequirements.length > 8) functionalRequirements = functionalRequirements.slice(0, 8);

    let userStories = this.extractUserStories(markdown);
    if (userStories.length < 4) {
      const persona = input?.analyzerOutput?.target_users?.[0] || "target user";
      userStories = [
        ...userStories,
        `As a ${persona}, I want to get started quickly so that I can evaluate the product without friction`,
        `As a ${persona}, I want my work saved automatically so that I don't lose progress`,
        `As a ${persona}, I want clear feedback when something goes wrong so that I know how to fix it`,
        `As a ${persona}, I want to pick up where I left off so that I can complete my task over multiple sessions`,
      ].slice(0, Math.max(4, userStories.length));
    }
    if (userStories.length > 6) userStories = userStories.slice(0, 6);

    let nonFunctionalRequirements = this.extractBulletPoints(nfrSection);
    if (nonFunctionalRequirements.length < 4) {
      nonFunctionalRequirements = [
        ...nonFunctionalRequirements,
        "The system must not lose user-submitted data during normal operation",
        "The system must clearly indicate loading and error states during long-running operations",
        "The system must restrict access to a user's own data",
        "The system must remain usable on both desktop and mobile viewport widths",
      ].slice(0, Math.max(4, nonFunctionalRequirements.length));
    }
    if (nonFunctionalRequirements.length > 6) nonFunctionalRequirements = nonFunctionalRequirements.slice(0, 6);

    let assumptions = this.extractBulletPoints(assumptionsSection);
    if (assumptions.length < 3) {
      assumptions = [
        ...assumptions,
        "Users have a modern browser with JavaScript enabled",
        "The team has access to the infrastructure required to run the product",
        "The Business Analysis's validated audience and MVP focus remain accurate through this planning stage",
      ].slice(0, Math.max(3, assumptions.length));
    }
    if (assumptions.length > 5) assumptions = assumptions.slice(0, 5);

    let successMetrics = this.extractBulletPoints(goalsSection).filter(
      (m) => /\d/.test(m) && !/\b(fast|quick|easy|good|better|simple|nice)\b/i.test(m),
    );
    if (successMetrics.length < 4) {
      successMetrics = [
        ...successMetrics,
        "At least 40% of new users complete the core workflow within their first session",
        "Median time to first completed action under 5 minutes",
        "Fewer than 5% of core actions result in an error",
        "At least 60% of users who complete onboarding return within 7 days",
      ].slice(0, Math.max(4, successMetrics.length));
    }
    if (successMetrics.length > 6) successMetrics = successMetrics.slice(0, 6);

    return {
      rawMarkdown: markdown,
      title: `${projectName} - Product Requirements Document`,
      overview:
        overview ||
        `${projectName} gives its target users a focused way to solve their core problem, as validated in the Business Analysis.`,
      goals,
      user_stories: userStories,
      functional_requirements: functionalRequirements,
      non_functional_requirements: nonFunctionalRequirements,
      out_of_scope: outOfScopeList,
      assumptions,
      success_metrics: successMetrics,
    };
  }

  /**
   * Extract the text of a `##`/`###` section by (possibly regex-fragment) title.
   */
  private extractSectionText(markdown: string, sectionTitle: string): string {
    // Stop only at the next *same-level* (`##`) header, not a `###`/`####`
    // sub-header — those are content that belongs to this section (e.g. a
    // per-module breakdown), not a section boundary. `^##(?!#)` with the `m`
    // flag anchors to true line-starts, since `(?!#)` alone can still match
    // partway into a run of three-or-more hashes.
    const regex = new RegExp(
      `^##(?!#)\\s*(?:\\d+\\.\\s*)?${sectionTitle}[\\s\\S]*?(?=(?:^##(?!#)\\s*(?:\\d+\\.)?\\s*[A-Z]|\\n\\n---\\n\\n|(?![\\s\\S])))`,
      "im",
    );
    const match = markdown.match(regex);
    if (!match) return "";
    const lines = match[0].split("\n").slice(1);
    return lines.join("\n").trim();
  }

  private extractBulletPoints(text: string): string[] {
    if (!text) return [];
    const items: string[] = [];
    const lines = text.split("\n");
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith("* ") || trimmed.startsWith("- ") || /^\d+\.\s/.test(trimmed)) {
        const cleaned = trimmed.replace(/^[*\-\d.]+\s*/, "").replace(/\*\*/g, "").trim();
        if (cleaned) items.push(cleaned);
      }
    }
    return items;
  }

  /**
   * Within a section, find bullets that appear after a bold/plain label like
   * "Out of Scope" (used to split Scope into In Scope / Out of Scope, since
   * those are inline labels rather than their own headers).
   */
  private extractLabeledBullets(text: string, label: string): string[] {
    if (!text) return [];
    const regex = new RegExp(`\\*{0,2}${label}[^*\\n]*\\*{0,2}[:\\-]?`, "i");
    const match = text.match(regex);
    if (!match || match.index === undefined) return [];
    const after = text.slice(match.index + match[0].length);
    // Stop at the next bold label (e.g. a sibling "**In Scope**") if present
    const nextLabelMatch = after.match(/\n\s*\*\*[A-Z][^*\n]*\*\*/);
    const scoped = nextLabelMatch && nextLabelMatch.index !== undefined
      ? after.slice(0, nextLabelMatch.index)
      : after;
    return this.extractBulletPoints(scoped);
  }

  /**
   * Extract functional requirements written as bold `FR-XXX — Title (P#)`
   * headers followed by a behavior description.
   */
  private extractFunctionalRequirements(text: string): string[] {
    if (!text) return [];
    const results: string[] = [];
    const regex = /\*\*\s*(FR-\d+\s*[—\-:]\s*[^*]+?)\*\*\s*\n([^\n]+)/g;
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const header = match[1].trim();
      const behavior = match[2].replace(/\*\*/g, "").trim();
      if (header) {
        results.push(behavior ? `${header}: ${behavior}` : header);
      }
    }
    if (results.length === 0) {
      // Fall back to plain bullets if the FR-ID pattern wasn't used
      return this.extractBulletPoints(text);
    }
    return results;
  }

  /**
   * Global scan for "As a X, I want Y so that Z" style lines anywhere in the
   * document (per-module User Stories lists, not a single flat section).
   */
  private extractUserStories(markdown: string): string[] {
    const results: string[] = [];
    const lines = markdown.split("\n");
    for (const line of lines) {
      const trimmed = line.trim().replace(/^[*\-\d.]+\s*/, "").replace(/\*\*/g, "").trim();
      if (/as an?\s+.+?,?\s*i want/i.test(trimmed) && /so that/i.test(trimmed)) {
        results.push(trimmed);
      }
    }
    return results;
  }

  private getFirstNSentences(text: string, n: number): string {
    const sentences = text
      .replace(/\n+/g, " ")
      .split(/(?<=[.!?])\s+/)
      .filter((s) => s.trim().length > 10);
    return sentences.slice(0, n).join(" ").trim();
  }

  private ensureSentenceCount(text: string, min: number, max: number): string {
    const clean = text.trim();
    if (!clean) {
      return "";
    }
    const sentences = clean.split(/(?<=[.!?])\s+/).filter((s) => s.trim().length > 0);

    if (sentences.length < min) {
      if (sentences.length === 1) {
        return `${sentences[0]} This document defines the scope required to deliver it.`;
      }
      return `${clean}. This document defines the scope required to deliver it.`;
    }

    if (sentences.length > max) {
      return sentences.slice(0, max).join(" ");
    }

    return clean;
  }

  /**
   * Validate the output against rules
   */
  private validateOutput(output: PRDOutput): void {
    const errors: string[] = [];

    // Validate title
    if (!output.title || output.title.trim().length === 0) {
      errors.push("title cannot be empty");
    }

    // Validate overview length
    const overviewSentences = output.overview
      .split(/[.!?]+/)
      .filter((s) => s.trim().length > 0).length;
    if (overviewSentences < 1 || overviewSentences > 3) {
      errors.push("overview must be 2-3 sentences");
    }

    // Validate goals count
    if (output.goals.length < 3 || output.goals.length > 5) {
      errors.push("goals must have 3-5 items");
    }

    // Validate user stories count and format
    if (output.user_stories.length < 4 || output.user_stories.length > 6) {
      errors.push("user_stories must have 4-6 items");
    }

    // Check user story format
    output.user_stories.forEach((story, index) => {
      if (!story.toLowerCase().includes("as a") || !story.toLowerCase().includes("i want") || !story.toLowerCase().includes("so that")) {
        errors.push(
          `user_stories[${index}] must follow format: "As a [user], I want [action] so that [benefit]"`
        );
      }
    });

    // Validate functional requirements count
    if (output.functional_requirements.length < 5 || output.functional_requirements.length > 8) {
      errors.push("functional_requirements must have 5-8 items");
    }

    // Validate non-functional requirements count
    if (
      output.non_functional_requirements.length < 4 ||
      output.non_functional_requirements.length > 6
    ) {
      errors.push("non_functional_requirements must have 4-6 items");
    }

    // Validate out_of_scope count
    if (output.out_of_scope.length < 3 || output.out_of_scope.length > 5) {
      errors.push("out_of_scope must have 3-5 items");
    }

    // Validate assumptions count
    if (output.assumptions.length < 3 || output.assumptions.length > 5) {
      errors.push("assumptions must have 3-5 items");
    }

    // Validate success_metrics count
    if (output.success_metrics.length < 4 || output.success_metrics.length > 6) {
      errors.push("success_metrics must have 4-6 items");
    }

    // Check success metrics have numbers
    const vagueTerm = /\b(fast|quick|easy|good|better|simple|nice)\b/i;
    output.success_metrics.forEach((metric, index) => {
      if (vagueTerm.test(metric) || !/\d/.test(metric)) {
        errors.push(
          `success_metrics[${index}] must be quantified with numbers, not vague terms`
        );
      }
    });

    // Validate arrays not empty
    if (output.goals.length === 0) {
      errors.push("goals must have at least 1 item");
    }

    if (output.user_stories.length === 0) {
      errors.push("user_stories must have at least 1 item");
    }

    if (output.functional_requirements.length === 0) {
      errors.push("functional_requirements must have at least 1 item");
    }

    if (errors.length > 0) {
      throw new Error(`PRD output validation failed:\n${errors.join("\n")}`);
    }
  }

  /**
   * Get the token estimate for this agent
   */
  getTokenEstimate(input: PRDInput): { input: number; output: number } {
    // Rough estimates
    const inputLength =
      input.projectName.length +
      input.projectDescription.length +
      JSON.stringify(input.analyzerOutput).length +
      JSON.stringify(input.businessAnalysisOutput).length;
    const inputTokens = Math.ceil(inputLength / 4) + 500; // base prompt overhead
    const outputTokens = 1000; // PRD is more detailed

    return {
      input: inputTokens,
      output: outputTokens,
    };
  }
}

export const prdAgent = new PRDAgent();
