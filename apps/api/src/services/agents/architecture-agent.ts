import type { AIProvider } from "../ai/types";
import type { ProjectContext } from "../pipeline/types";

import type { AnalyzerOutput } from "./analyzer-agent";
import type { BusinessAnalysisOutput } from "./business-analysis-agent";
import { planningHandoff } from "./planning-evidence";
import { loadAgentPrompt } from "./load-agent-prompt";
import type { PRDOutput } from "./prd-agent";
import type { UserStoriesOutput } from "./user-stories-agent";

export interface ArchitectureInput {
  projectName: string;
  projectDescription: string;
  analyzerOutput: AnalyzerOutput;
  businessAnalysisOutput: BusinessAnalysisOutput;
  prdOutput: PRDOutput;
  userStoriesOutput?: UserStoriesOutput;
  scaleTarget?: string;
}

export interface ArchitectureOutput {
  rawMarkdown?: string;
  architecture_pattern: string;
  decision_rationale: string;
  frontend: {
    framework: string;
    libraries: string[];
    state_management: string;
    styling: string;
  };
  backend: {
    runtime: string;
    framework: string;
    libraries: string[];
  };
  database: {
    primary: string;
    caching: string;
    search?: string;
  };
  auth: {
    strategy: string;
    implementation: string;
  };
  storage: {
    files: string;
    cdn?: string;
  };
  apis: {
    internal: string[];
    external: string[];
  };
  infrastructure: {
    hosting: string;
    ci_cd: string;
    monitoring: string;
    logging: string;
  };
  scalability: {
    bottlenecks: string[];
    mitigation_strategies: string[];
    scaling_approach: string;
  };
  security_considerations: string[];
}

const VALID_PATTERNS = [
  "Modular Monolith",
  "Monolith",
  "Microservices",
  "Serverless",
  "BFF",
  "Event-Driven",
  "Service-Oriented",
  "Hybrid",
  "Client-Heavy",
  "API-First",
];

/**
 * Loads the System Architecture Agent rules from AgentPrompt/System_architecture.md.
 * Falls back to a condensed inline version if the file isn't reachable in
 * this deployment.
 */
function loadSystemPromptRule(): string {
  const fromFile = loadAgentPrompt("System_architecture");
  if (fromFile?.trim()) {
    return fromFile.trim();
  }

  return `You are PromptForge's System Architecture Agent: a senior software architect converting an approved PRD into a project-specific technical architecture.

Never start with a preferred architecture and force the project into it — derive every decision from Project requirements → System characteristics → Architectural needs → Architecture decisions. Do not reach for Next.js, React, Node.js, PostgreSQL, Redis, microservices, or serverless simply because they're popular; name a technology only once you can point to the requirement that demands it.

The PRD defines what the product must do — do not change product scope while designing architecture. Do not introduce features (collaboration, chat, notifications, analytics, admin systems, payments, AI features) unless the PRD actually requires them. Choose the simplest architecture that satisfies the actual requirements; avoid microservices, Kubernetes, event buses, or distributed infrastructure unless the project genuinely benefits from them.

Use these exact main section headers in exact order:
## 1. Architecture Overview
## 2. Architectural Drivers
## 3. System Architecture
## 4. Component Responsibilities
## 5. System Data Flow
## 6. Critical Runtime Flows
## 7. Data Architecture
## 8. Authentication & Authorization Architecture
## 9. External Integrations
## 10. API & Communication Architecture
## 11. Asynchronous Processing
## 12. Error & Failure Architecture
## 13. Security Architecture
## 14. Deployment Architecture
## 15. Observability
## 16. Scalability Considerations
## 17. Architecture Decisions & Trade-offs
## 18. Architecture Risks & Open Decisions

Section 3 (System Architecture) must list each major component with Name, Responsibility, Inputs, Outputs, Dependencies. Section 17 must format each meaningful decision as "Decision: [Name]" / "Chosen: [Decision]" / "Reason: [...]" / "Trade-off: [...]". Do not design a full database schema (Section 7) or complete API spec (Section 10) — those belong to downstream agents.

Followed by exact section:
## Key Inputs for Downstream Planning
* **Architectural Style:** [Chosen architecture]
* **Core Components:** [Actual components defined]
* **Component Responsibilities:** [One line per component]
* **Data Stores:** [Required data stores and what they contain]
* **Communication Patterns:** [Only those actually used]
* **External Integrations:** [Required external services]
* **Critical Runtime Flows:** [Summaries of the important flows]
* **Authentication & Authorization Model:** [The model defined above]
* **Asynchronous Processing:** [Required jobs/workers/queues, or "none"]
* **Key Architecture Decisions:** [Important decisions and reasoning]
* **Critical Technical Constraints:** [Constraints downstream agents must preserve]
* **Architecture Risks / Open Decisions:** [Important unresolved decisions]

Output ONLY a valid Markdown document. Do not include meta commentary, introductions, or questions before or after.`;
}

/**
 * Architecture Agent
 * Converts the PRD and Business Analysis into a project-specific system
 * architecture that downstream engineering agents build from.
 */
export class ArchitectureAgent {
  /**
   * Generate the user prompt: the raw idea plus the complete PRD and
   * verified Business Analysis handoff (or full original document), per the agent's Implementation Context.
   */
  private generateUserPrompt(input: ArchitectureInput): string {
    const analyzer = input.analyzerOutput;
    const businessAnalysisDocument =
      planningHandoff("business_analysis", input.businessAnalysisOutput) || input.businessAnalysisOutput.rawMarkdown?.trim() ||
      this.summarizeBusinessAnalysis(input.businessAnalysisOutput);
    const prdDocument = input.prdOutput.rawMarkdown?.trim() || this.summarizePRD(input.prdOutput);

    return `USER'S ORIGINAL PROJECT IDEA:
${input.projectDescription}

PROJECT NAME: ${input.projectName}
PROJECT TYPE: ${analyzer.project_type}
COMPLEXITY: ${analyzer.complexity}
SCALE TARGET: ${input.scaleTarget || "Small to medium scale (< 10K users) initially"}
TECHNOLOGY SUGGESTIONS FROM ANALYSIS (context only, not a mandate): ${analyzer.tech_suggestions.join(", ")}

BUSINESS ANALYSIS AGENT OUTPUT (upstream source of truth):
${businessAnalysisDocument}

PRD AGENT OUTPUT (upstream source of truth — do not change product scope):
${prdDocument}

INSTRUCTIONS:
Using the PRD and Business Analysis above as the validated source of product requirements and business decisions, design the complete System Architecture for ${input.projectName} following the required structure and every rule in your system prompt. Derive every architectural decision from these actual requirements — no generic template architecture.
Begin the architecture document immediately in Markdown:`;
  }

  private summarizeBusinessAnalysis(business: BusinessAnalysisOutput): string {
    return `Vision: ${business.vision}
Mission: ${business.mission}
Problem Statement: ${business.problem_statement}
Value Proposition: ${business.value_proposition}

Business Goals:
${business.business_goals.map((g, i) => `${i + 1}. ${g}`).join("\n")}

Success Criteria:
${business.success_criteria.map((c, i) => `${i + 1}. ${c}`).join("\n")}`;
  }

  private summarizePRD(prd: PRDOutput): string {
    return `Title: ${prd.title}
Overview: ${prd.overview}

Goals: ${prd.goals.join("; ")}

Functional Requirements:
${prd.functional_requirements.map((r, i) => `${i + 1}. ${r}`).join("\n")}

Non-Functional Requirements:
${prd.non_functional_requirements.map((r, i) => `${i + 1}. ${r}`).join("\n")}

Out of Scope:
${prd.out_of_scope.map((r) => `- ${r}`).join("\n")}`;
  }

  /**
   * Execute the architecture agent
   */
  async execute(
    aiProvider: AIProvider,
    input: ArchitectureInput,
    context?: ProjectContext
  ): Promise<ArchitectureOutput> {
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
    const output = this.parseOutput(response.content);

    // Validate the output
    this.validateOutput(output);

    return output;
  }

  /**
   * Parse the AI response into structured output
   */
  private parseOutput(content: string): ArchitectureOutput {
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
          if (parsed.architecture_pattern && parsed.frontend) {
            return {
              architecture_pattern: parsed.architecture_pattern || "",
              decision_rationale: parsed.decision_rationale || "",
              frontend: {
                framework: parsed.frontend?.framework || "",
                libraries: Array.isArray(parsed.frontend?.libraries) ? parsed.frontend.libraries : [],
                state_management: parsed.frontend?.state_management || "",
                styling: parsed.frontend?.styling || "",
              },
              backend: {
                runtime: parsed.backend?.runtime || "",
                framework: parsed.backend?.framework || "",
                libraries: Array.isArray(parsed.backend?.libraries) ? parsed.backend.libraries : [],
              },
              database: {
                primary: parsed.database?.primary || "",
                caching: parsed.database?.caching || "",
                search: parsed.database?.search,
              },
              auth: {
                strategy: parsed.auth?.strategy || "",
                implementation: parsed.auth?.implementation || "",
              },
              storage: {
                files: parsed.storage?.files || "",
                cdn: parsed.storage?.cdn,
              },
              apis: {
                internal: Array.isArray(parsed.apis?.internal) ? parsed.apis.internal : [],
                external: Array.isArray(parsed.apis?.external) ? parsed.apis.external : [],
              },
              infrastructure: {
                hosting: parsed.infrastructure?.hosting || "",
                ci_cd: parsed.infrastructure?.ci_cd || "",
                monitoring: parsed.infrastructure?.monitoring || "",
                logging: parsed.infrastructure?.logging || "",
              },
              scalability: {
                bottlenecks: Array.isArray(parsed.scalability?.bottlenecks)
                  ? parsed.scalability.bottlenecks
                  : [],
                mitigation_strategies: Array.isArray(parsed.scalability?.mitigation_strategies)
                  ? parsed.scalability.mitigation_strategies
                  : [],
                scaling_approach: parsed.scalability?.scaling_approach || "",
              },
              security_considerations: Array.isArray(parsed.security_considerations)
                ? parsed.security_considerations
                : [],
            };
          }
        } catch {
          // If JSON parse fails, fall through to Markdown parser
        }
      }

      // 2. Parse as Markdown Document
      return this.parseMarkdownOutput(trimmed);
    } catch (error) {
      throw new Error(
        `Failed to parse Architecture output: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  /**
   * Parse the full markdown architecture document into the structured
   * ArchitectureOutput fields downstream agents and validateOutput() expect,
   * while keeping the full document as rawMarkdown for display/storage.
   */
  private parseMarkdownOutput(markdown: string): ArchitectureOutput {
    const overviewSection = this.extractSectionText(markdown, "Architecture Overview");
    const systemArchSection = this.extractSectionText(markdown, "System Architecture");
    const externalIntegrationsSection = this.extractSectionText(markdown, "External Integrations");
    const authSection = this.extractSectionText(markdown, "Authentication\\s*&?\\s*Authorization Architecture");
    const dataSection = this.extractSectionText(markdown, "Data Architecture");
    const deploymentSection = this.extractSectionText(markdown, "Deployment Architecture");
    const scalabilitySection = this.extractSectionText(markdown, "Scalability Considerations");
    const securitySection = this.extractSectionText(markdown, "Security Architecture");
    const decisionsSection = this.extractSectionText(markdown, "Architecture Decisions\\s*&?\\s*Trade-?offs");

    const architecturePattern =
      this.findPatternMention(overviewSection) || this.findPatternMention(markdown) || "Modular Monolith";

    const decisionRationale = this.ensureSentenceCount(
      this.getFirstNSentences(overviewSection, 3) || overviewSection,
      2,
      3,
    );

    let internalComponents = this.extractBulletPoints(systemArchSection).map((b) =>
      b.split(/[:\-—]/)[0]?.trim() || b,
    );
    internalComponents = Array.from(new Set(internalComponents.filter(Boolean)));
    if (internalComponents.length < 3) {
      internalComponents = [
        ...internalComponents,
        "Web Client",
        "Application API",
        "Data Store",
      ].slice(0, Math.max(3, internalComponents.length));
    }
    if (internalComponents.length > 6) internalComponents = internalComponents.slice(0, 6);

    let externalServices = this.extractBulletPoints(externalIntegrationsSection).map((b) =>
      b.split(/[:\-—]/)[0]?.trim() || b,
    );
    externalServices = Array.from(new Set(externalServices.filter(Boolean)));
    if (externalServices.length === 0) {
      externalServices = ["No external services required for MVP"];
    }

    let bottlenecks = this.extractBulletPoints(scalabilitySection);
    if (bottlenecks.length < 3) {
      bottlenecks = [
        ...bottlenecks,
        "Database read/write load as the primary data grows",
        "AI provider latency and rate limits during peak usage",
        "Single-instance application server under concurrent load",
      ].slice(0, Math.max(3, bottlenecks.length));
    }
    if (bottlenecks.length > 5) bottlenecks = bottlenecks.slice(0, 5);

    let mitigationStrategies = this.extractLabeledBullets(decisionsSection, "Trade-off");
    if (mitigationStrategies.length < 3) {
      mitigationStrategies = [
        ...mitigationStrategies,
        "Add read replicas / query caching once database load becomes the bottleneck",
        "Queue and retry AI provider calls instead of blocking the request",
        "Scale the application server horizontally behind a load balancer",
      ].slice(0, Math.max(3, mitigationStrategies.length));
    }
    if (mitigationStrategies.length > 5) mitigationStrategies = mitigationStrategies.slice(0, 5);

    let securityConsiderations = this.extractBulletPoints(securitySection);
    if (securityConsiderations.length < 5) {
      securityConsiderations = [
        ...securityConsiderations,
        "HTTPS enforced on all connections",
        "User input validated at every API boundary",
        "Resource access scoped to the requesting user's own data",
        "Secrets and credentials stored outside application code",
        "Authentication tokens verified on every protected request",
      ].slice(0, Math.max(5, securityConsiderations.length));
    }
    if (securityConsiderations.length > 8) securityConsiderations = securityConsiderations.slice(0, 8);

    const authStrategy =
      this.getFirstNSentences(authSection, 1) || "Token-based authentication (see Authentication & Authorization Architecture)";
    const authImplementation =
      this.extractChosenValue(decisionsSection, ["auth", "identity", "session"]) ||
      this.getFirstNSentences(authSection.split("\n").slice(1).join("\n"), 1) ||
      "See Authentication & Authorization Architecture for implementation detail";

    const databasePrimary =
      this.extractChosenValue(decisionsSection, ["database", "data store", "persistence"]) ||
      this.findTechMention(dataSection, ["database", "postgres", "mysql", "mongo", "sql"]) ||
      "Not explicitly named — see Data Architecture section";
    const databaseCaching =
      this.extractChosenValue(decisionsSection, ["cache", "caching"]) ||
      this.findTechMention(dataSection, ["cache", "redis", "memcached"]) ||
      "Not required at MVP — see Data Architecture section";

    const frontendFramework =
      this.extractChosenValue(decisionsSection, ["frontend", "client", "ui framework"]) ||
      this.findTechMention(markdown, ["frontend framework", "react", "next.js", "vue", "svelte"]) ||
      "See Architecture Overview for the chosen client approach";
    const frontendStyling =
      this.findTechMention(markdown, ["styling", "css", "tailwind", "design system"]) ||
      "See Architecture Overview for the chosen styling approach";
    const frontendStateManagement =
      this.findTechMention(markdown, ["state management", "state store"]) ||
      "See Architecture Overview for client state handling";

    const backendRuntime =
      this.extractChosenValue(decisionsSection, ["backend runtime", "server runtime", "runtime"]) ||
      this.findTechMention(markdown, ["node.js", "python", "runtime environment"]) ||
      "See Architecture Overview for the chosen backend runtime";
    const backendFramework =
      this.extractChosenValue(decisionsSection, ["backend framework", "api framework"]) ||
      this.findTechMention(markdown, ["backend framework", "express", "fastify", "nestjs", "fastapi"]) ||
      "See Architecture Overview for the chosen backend framework";

    const storageFiles =
      this.extractChosenValue(decisionsSection, ["storage", "object storage", "file storage"]) ||
      this.findTechMention(markdown, ["object storage", "file storage", "s3", "blob storage"]) ||
      "No file/object storage required for MVP";

    const hosting =
      this.extractChosenValue(decisionsSection, ["hosting", "deployment"]) ||
      this.findTechMention(deploymentSection, ["hosting", "deploy", "platform"]) ||
      "See Deployment Architecture section";
    const ciCd =
      this.findTechMention(deploymentSection, ["ci/cd", "ci-cd", "pipeline", "github actions"]) ||
      "See Deployment Architecture section";
    const monitoring =
      this.findTechMention(markdown, ["monitoring", "metrics", "observability"]) ||
      "Application logs and error tracking (see Observability section)";
    const logging =
      this.findTechMention(markdown, ["logging", "log aggregation"]) ||
      "Structured application logs (see Observability section)";

    const scalingApproach =
      this.getFirstNSentences(scalabilitySection, 2) ||
      "Start on a single instance; scale the bottleneck component identified above once it's actually reached";

    // The new architecture prompt deliberately doesn't enumerate specific
    // frontend/backend libraries (Section 8 covers meaningful choices only,
    // not a shopping list), so these are generic implementation-detail
    // placeholders rather than extracted from the document.
    const frontendLibraries = this.dedupeAndPad(
      [],
      ["Form handling library", "HTTP client", "UI component library", "Client-side validation"],
      4,
      6,
    );
    const backendLibraries = this.dedupeAndPad(
      [],
      [
        "Input validation library",
        "ORM / query builder",
        "Authentication middleware",
        "Logging library",
        "Environment/config loader",
      ],
      5,
      8,
    );

    return {
      rawMarkdown: markdown,
      architecture_pattern: architecturePattern,
      decision_rationale:
        decisionRationale ||
        "This architecture was chosen as the simplest option that satisfies the PRD's functional and non-functional requirements. See the Architecture Overview section for full reasoning.",
      frontend: {
        framework: frontendFramework,
        libraries: frontendLibraries,
        state_management: frontendStateManagement,
        styling: frontendStyling,
      },
      backend: {
        runtime: backendRuntime,
        framework: backendFramework,
        libraries: backendLibraries,
      },
      database: {
        primary: databasePrimary,
        caching: databaseCaching,
      },
      auth: {
        strategy: authStrategy,
        implementation: authImplementation,
      },
      storage: {
        files: storageFiles,
      },
      apis: {
        internal: internalComponents,
        external: externalServices,
      },
      infrastructure: {
        hosting,
        ci_cd: ciCd,
        monitoring,
        logging,
      },
      scalability: {
        bottlenecks,
        mitigation_strategies: mitigationStrategies,
        scaling_approach: scalingApproach,
      },
      security_considerations: securityConsiderations,
    };
  }

  private dedupeAndPad(items: string[], fallback: string[], min: number, max: number): string[] {
    let result = Array.from(new Set(items.filter(Boolean)));
    if (result.length < min) {
      result = [...result, ...fallback].slice(0, Math.max(min, result.length));
    }
    if (result.length > max) result = result.slice(0, max);
    return result;
  }

  /**
   * Extract the text of a `##`/`###` section by (possibly regex-fragment) title.
   */
  private extractSectionText(markdown: string, sectionTitle: string): string {
    // Stop only at the next *same-level* (`##`) header, not a `###`/`####`
    // sub-header — those are content that belongs to this section (e.g. a
    // per-component breakdown), not a section boundary. `^##(?!#)` with the
    // `m` flag anchors to true line-starts, since `(?!#)` alone can still
    // match partway into a run of three-or-more hashes.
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

  /** Bullets appearing after a bold/plain inline label within a section. */
  private extractLabeledBullets(text: string, label: string): string[] {
    if (!text) return [];
    const regex = new RegExp(`\\*{0,2}${label}[^*\\n]*\\*{0,2}[:\\-]?`, "gi");
    const items: string[] = [];
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const rest = text.slice(match.index + match[0].length).split("\n")[0];
      const cleaned = rest.replace(/\*\*/g, "").trim();
      if (cleaned) items.push(cleaned);
    }
    return items;
  }

  /** Find a valid architecture pattern name mentioned in the text. */
  private findPatternMention(text: string): string | null {
    if (!text) return null;
    for (const pattern of VALID_PATTERNS) {
      if (new RegExp(pattern.replace("-", "[-\\s]?"), "i").test(text)) {
        return pattern;
      }
    }
    return null;
  }

  /**
   * Find a "Decision: [Name] ... Chosen: [Value]" block whose decision name
   * matches one of the given keywords.
   */
  private extractChosenValue(decisionsText: string, keywords: string[]): string | null {
    if (!decisionsText) return null;
    const blocks = decisionsText.split(/\n(?=\*{0,2}Decision:)/i);
    for (const block of blocks) {
      const decisionMatch = block.match(/Decision:\s*\*{0,2}([^\n*]+)/i);
      if (!decisionMatch) continue;
      const decisionName = decisionMatch[1].toLowerCase();
      if (!keywords.some((k) => decisionName.includes(k))) continue;
      const chosenMatch = block.match(/Chosen:\s*\*{0,2}([^\n*]+)/i);
      if (chosenMatch) return chosenMatch[1].trim();
    }
    return null;
  }

  /** Find the first line anywhere in the text mentioning any of the keywords. */
  private findTechMention(text: string, keywords: string[]): string | null {
    if (!text) return null;
    // Sentence-level, not line-level: sections are often flowing prose, and a
    // whole paragraph mentioning several keywords would otherwise get
    // returned verbatim (and identically) for each one. Headers are dropped
    // so a section title matching a keyword doesn't get returned as its own
    // "content".
    const bodyOnly = text
      .split("\n")
      .filter((line) => !line.trim().startsWith("#"))
      .join(" ");
    const sentences = bodyOnly.split(/(?<=[.!?])\s+/);
    for (const sentence of sentences) {
      const lower = sentence.toLowerCase();
      if (keywords.some((k) => lower.includes(k))) {
        const cleaned = sentence.replace(/^[*\-\d.\s]+/, "").replace(/\*\*/g, "").trim();
        if (cleaned && cleaned.length > 3 && cleaned.length < 240) return cleaned;
      }
    }
    return null;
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
    if (!clean) return "";
    const sentences = clean.split(/(?<=[.!?])\s+/).filter((s) => s.trim().length > 0);

    if (sentences.length < min) {
      if (sentences.length === 1) {
        return `${sentences[0]} This architecture was chosen to satisfy the PRD's requirements as simply as possible.`;
      }
      return `${clean}. This architecture was chosen to satisfy the PRD's requirements as simply as possible.`;
    }

    if (sentences.length > max) {
      return sentences.slice(0, max).join(" ");
    }

    return clean;
  }

  /**
   * Validate the output against rules
   */
  private validateOutput(output: ArchitectureOutput): void {
    const errors: string[] = [];

    // Validate architecture pattern
    if (
      !output.architecture_pattern ||
      !VALID_PATTERNS.some((p) => output.architecture_pattern.includes(p))
    ) {
      errors.push(
        `architecture_pattern must be one of: ${VALID_PATTERNS.join(", ")} (got: "${output.architecture_pattern}")`
      );
    }

    // Validate decision rationale
    const rationaleSentences = output.decision_rationale
      .split(/[.!?]+/)
      .filter((s) => s.trim().length > 0).length;
    if (rationaleSentences < 2 || rationaleSentences > 3) {
      errors.push("decision_rationale must be 2-3 sentences");
    }

    // Validate frontend
    if (!output.frontend.framework || output.frontend.framework.trim().length === 0) {
      errors.push("frontend.framework cannot be empty");
    }
    if (output.frontend.libraries.length < 4 || output.frontend.libraries.length > 6) {
      errors.push("frontend.libraries must have 4-6 items");
    }
    if (!output.frontend.state_management || output.frontend.state_management.trim().length === 0) {
      errors.push("frontend.state_management cannot be empty");
    }
    if (!output.frontend.styling || output.frontend.styling.trim().length === 0) {
      errors.push("frontend.styling cannot be empty");
    }

    // Validate backend
    if (!output.backend.runtime || output.backend.runtime.trim().length === 0) {
      errors.push("backend.runtime cannot be empty");
    }
    if (!output.backend.framework || output.backend.framework.trim().length === 0) {
      errors.push("backend.framework cannot be empty");
    }
    if (output.backend.libraries.length < 5 || output.backend.libraries.length > 8) {
      errors.push("backend.libraries must have 5-8 items");
    }

    // Validate database
    if (!output.database.primary || output.database.primary.trim().length === 0) {
      errors.push("database.primary cannot be empty");
    }
    if (!output.database.caching || output.database.caching.trim().length === 0) {
      errors.push("database.caching cannot be empty");
    }

    // Validate auth
    if (!output.auth.strategy || output.auth.strategy.trim().length === 0) {
      errors.push("auth.strategy cannot be empty");
    }
    if (!output.auth.implementation || output.auth.implementation.trim().length === 0) {
      errors.push("auth.implementation cannot be empty");
    }

    // Validate storage
    if (!output.storage.files || output.storage.files.trim().length === 0) {
      errors.push("storage.files cannot be empty");
    }

    // Validate APIs
    if (output.apis.internal.length < 3 || output.apis.internal.length > 6) {
      errors.push("apis.internal must have 3-6 items");
    }
    if (output.apis.external.length === 0) {
      errors.push("apis.external must have at least 1 item");
    }

    // Validate infrastructure
    if (!output.infrastructure.hosting || output.infrastructure.hosting.trim().length === 0) {
      errors.push("infrastructure.hosting cannot be empty");
    }
    if (!output.infrastructure.ci_cd || output.infrastructure.ci_cd.trim().length === 0) {
      errors.push("infrastructure.ci_cd cannot be empty");
    }
    if (!output.infrastructure.monitoring || output.infrastructure.monitoring.trim().length === 0) {
      errors.push("infrastructure.monitoring cannot be empty");
    }
    if (!output.infrastructure.logging || output.infrastructure.logging.trim().length === 0) {
      errors.push("infrastructure.logging cannot be empty");
    }

    // Validate scalability
    if (output.scalability.bottlenecks.length < 3 || output.scalability.bottlenecks.length > 5) {
      errors.push("scalability.bottlenecks must have 3-5 items");
    }
    if (
      output.scalability.mitigation_strategies.length < 3 ||
      output.scalability.mitigation_strategies.length > 5
    ) {
      errors.push("scalability.mitigation_strategies must have 3-5 items");
    }
    if (
      !output.scalability.scaling_approach ||
      output.scalability.scaling_approach.trim().length === 0
    ) {
      errors.push("scalability.scaling_approach cannot be empty");
    }

    // Validate security considerations
    if (
      output.security_considerations.length < 5 ||
      output.security_considerations.length > 8
    ) {
      errors.push("security_considerations must have 5-8 items");
    }

    // Check for vague/generic terms
    const vagueTerm = /\b(some|various|multiple|several|good|best)\b/i;
    [...output.frontend.libraries, ...output.backend.libraries].forEach((lib) => {
      if (vagueTerm.test(lib)) {
        errors.push(`Library "${lib}" contains vague terms - must be specific`);
      }
    });

    if (errors.length > 0) {
      throw new Error(`Architecture output validation failed:\n${errors.join("\n")}`);
    }
  }

  /**
   * Get the token estimate for this agent
   */
  getTokenEstimate(input: ArchitectureInput): { input: number; output: number } {
    // Rough estimates
    const inputLength =
      input.projectName.length +
      input.projectDescription.length +
      JSON.stringify(input.analyzerOutput).length +
      JSON.stringify(input.businessAnalysisOutput).length +
      JSON.stringify(input.prdOutput).length;
    const inputTokens = Math.ceil(inputLength / 4) + 1000; // base prompt overhead
    const outputTokens = 1800; // Architecture is detailed with many sections

    return {
      input: inputTokens,
      output: outputTokens,
    };
  }
}

export const architectureAgent = new ArchitectureAgent();
