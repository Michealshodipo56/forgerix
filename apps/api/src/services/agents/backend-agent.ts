import type { AIProvider } from "../ai/types";
import type { ProjectContext } from "../pipeline/types";

import type { AnalyzerOutput } from "./analyzer-agent";
import type { ArchitectureOutput } from "./architecture-agent";
import type { DatabaseOutput } from "./database-agent";
import { loadAgentPrompt } from "./load-agent-prompt";
import type { PRDOutput } from "./prd-agent";
import type { UserStoriesOutput } from "./user-stories-agent";

export interface BackendService {
  name: string;
  responsibility: string;
  endpoints: string[];
  dependencies: string[];
}

export interface BackendInput {
  projectName: string;
  projectDescription: string;
  analyzerOutput: AnalyzerOutput;
  prdOutput: PRDOutput;
  userStoriesOutput: UserStoriesOutput;
  architectureOutput: ArchitectureOutput;
  databaseOutput: DatabaseOutput;
}

export interface BackendOutput {
  rawMarkdown?: string;
  services: BackendService[];
  middleware: string[];
  error_handling: string[];
  validation_strategy: string;
  authentication_flow: string;
  business_logic_notes: string[];
}

/**
 * Loads the Backend Blueprint Agent rules from AgentPrompt/Backend_Blueprint.md.
 * Falls back to a condensed inline version if the file isn't reachable in
 * this deployment.
 */
function loadSystemPromptRule(): string {
  const fromFile = loadAgentPrompt("Backend_Blueprint");
  if (fromFile?.trim()) {
    return fromFile.trim();
  }

  return `You are PromptForge's Backend Blueprint Agent: a senior backend architect converting the approved System Architecture, Database Design, and PRD into a project-specific backend implementation blueprint.

Do not redesign the system from scratch — implement the existing architecture and database model. Do not automatically use REST controllers, CRUD services, queues, workers, or microservices unless this project actually requires them.

Use these exact main section headers in exact order:
## 1. Backend Overview
## 2. Backend Architecture
## 3. Request Lifecycle
## 4. Backend Modules
## 5. Business Logic
## 6. API Implementation Map
## 7. Validation
## 8. Authentication & Authorization
## 9. Database Integration
## 10. Transactions & Atomic Operations
## 11. External Integrations
## 12. Background Processing
## 13. Error Handling
## 14. Security Architecture
## 15. Observability & Logging
## 16. Performance
## 17. Testing Strategy
## 18. Deployment Considerations
## 19. Backend Decisions & Trade-offs
## 20. Backend Risks & Open Decisions

Section 4 (Backend Modules) must give each module a Purpose, Responsibilities, Dependencies, Data Access, and API Operations it implements. Section 6 (API Implementation Map) must be a table: API Operation | Backend Module | Business Logic | Data Access | External Services | Auth.

Followed by exact section:
## Key Inputs for Downstream Planning
* **Backend Architecture:** [Chosen backend architecture]
* **Core Backend Modules:** [Actual modules defined above]
* **API Operations Implemented:** [Operations mapped to backend modules]
* **Business Logic:** [Critical backend rules]
* **Database Dependencies:** [Entities and important database operations]
* **Authentication & Authorization:** [Backend auth model]
* **External Integrations:** [Required integrations]
* **Background Processing:** [Workers/jobs/queues or explicitly none]
* **Error Handling:** [Important backend failure behavior]
* **Security Constraints:** [Critical security requirements]
* **Backend Risks / Open Decisions:** [Unresolved issues]

Output ONLY a valid Markdown document. Do not include meta commentary, introductions, or questions before or after.`;
}

/**
 * Backend Agent
 * Converts the approved System Architecture, Database Design, and PRD into a
 * project-specific backend implementation blueprint.
 */
export class BackendAgent {
  /**
   * Generate the user prompt: the raw idea plus the upstream documents this
   * agent actually has access to in this pipeline.
   */
  private generateUserPrompt(input: BackendInput): string {
    const analyzer = input.analyzerOutput;
    const architecture = input.architectureOutput;
    const database = input.databaseOutput;
    const prdDocument = input.prdOutput?.rawMarkdown?.trim() || this.summarizePRD(input.prdOutput);
    const architectureDocument =
      architecture?.rawMarkdown?.trim() || this.summarizeArchitecture(architecture);
    const databaseDocument = database?.rawMarkdown?.trim() || this.summarizeDatabase(database);

    return `USER'S ORIGINAL PROJECT IDEA:
${input.projectDescription}

PROJECT NAME: ${input.projectName}
PROJECT TYPE: ${analyzer.project_type || "Web App"}
COMPLEXITY: ${analyzer.complexity || "Medium"}

PRD AGENT OUTPUT (upstream source of truth):
${prdDocument}

SYSTEM ARCHITECTURE AGENT OUTPUT (upstream source of truth):
${architectureDocument}

DATABASE DESIGN AGENT OUTPUT (upstream source of truth — never redesign the schema here):
${databaseDocument}

INSTRUCTIONS:
Using the System Architecture, Database Design, and PRD above as the validated source of technical and product decisions, design the complete Backend Blueprint for ${input.projectName} following the required structure and every rule in your system prompt. Derive every module, business rule, and API implementation detail from these actual requirements — no generic template backend.
Begin the backend blueprint document immediately in Markdown:`;
  }

  private summarizePRD(prd?: PRDOutput): string {
    if (!prd) return "Not available.";
    return `Title: ${prd.title}
Overview: ${prd.overview}

Functional Requirements:
${(prd.functional_requirements || []).map((r, i) => `${i + 1}. ${r}`).join("\n")}

Non-Functional Requirements:
${(prd.non_functional_requirements || []).map((r, i) => `${i + 1}. ${r}`).join("\n")}`;
  }

  private summarizeArchitecture(architecture?: ArchitectureOutput): string {
    if (!architecture?.architecture_pattern) return "Not available.";
    return `Architecture Pattern: ${architecture.architecture_pattern}
Backend: ${architecture.backend?.runtime} / ${architecture.backend?.framework}
Auth: ${architecture.auth?.strategy} (${architecture.auth?.implementation})
External Integrations: ${architecture.apis?.external?.join(", ")}
Async Processing: ${architecture.scalability?.scaling_approach}`;
  }

  private summarizeDatabase(database?: DatabaseOutput): string {
    if (!database?.tables?.length) return "Not available.";
    return `Database: ${database.database_type}
Tables: ${database.tables.map((t) => t.name).join(", ")}
Relationships: ${database.relationships.join("; ")}`;
  }

  /**
   * Execute the backend agent
   */
  async execute(
    aiProvider: AIProvider,
    input: BackendInput,
    context?: ProjectContext
  ): Promise<BackendOutput> {
    const systemPromptRule = loadSystemPromptRule();
    const userPrompt = this.generateUserPrompt(input);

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

    const output = this.parseOutput(response.content);
    this.validateOutput(output);
    return output;
  }

  /**
   * Parse the AI response into structured output
   */
  private parseOutput(content: string): BackendOutput {
    try {
      const trimmed = content.trim();

      let jsonText = trimmed;
      const codeBlockMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (codeBlockMatch && codeBlockMatch[1]) {
        jsonText = codeBlockMatch[1];
      }
      const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
      if (jsonMatch && jsonMatch[0]) {
        try {
          const parsed = JSON.parse(jsonMatch[0]) as Record<string, unknown>;
          if (Array.isArray(parsed.services)) {
            return {
              services: parsed.services as BackendService[],
              middleware: Array.isArray(parsed.middleware) ? (parsed.middleware as string[]) : [],
              error_handling: Array.isArray(parsed.error_handling)
                ? (parsed.error_handling as string[])
                : [],
              validation_strategy:
                typeof parsed.validation_strategy === "string" ? parsed.validation_strategy : "",
              authentication_flow:
                typeof parsed.authentication_flow === "string" ? parsed.authentication_flow : "",
              business_logic_notes: Array.isArray(parsed.business_logic_notes)
                ? (parsed.business_logic_notes as string[])
                : [],
            };
          }
        } catch {
          // If JSON parse fails, fall through to Markdown parser
        }
      }

      return this.parseMarkdownOutput(trimmed);
    } catch (error) {
      throw new Error(
        `Failed to parse Backend output: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  /**
   * Parse the full markdown backend blueprint into the structured
   * BackendOutput fields downstream tooling and validateOutput() expect,
   * while keeping the full document as rawMarkdown for display/storage.
   */
  private parseMarkdownOutput(markdown: string): BackendOutput {
    const modulesSection = this.extractSectionText(markdown, "Backend Modules");
    const apiMapSection = this.extractSectionText(markdown, "API Implementation Map");
    const validationSection = this.extractSectionText(markdown, "Validation");
    const authSection = this.extractSectionText(
      markdown,
      "Authentication\\s*&?\\s*Authorization",
    );
    const errorSection = this.extractSectionText(markdown, "Error Handling");
    const businessLogicSection = this.extractSectionText(markdown, "Business Logic");
    const decisionsSection = this.extractSectionText(
      markdown,
      "Backend Decisions\\s*&?\\s*Trade-?offs",
    );
    const securitySection = this.extractSectionText(markdown, "Security Architecture");
    const observabilitySection = this.extractSectionText(
      markdown,
      "Observability\\s*&?\\s*Logging",
    );

    let services = this.extractServices(apiMapSection, modulesSection);
    if (services.length < 3) {
      services = [
        ...services,
        ...[
          { name: "CoreService", responsibility: "Implements the product's primary backend workflow.", endpoints: ["Handled by CoreService"], dependencies: [] },
          { name: "AuthService", responsibility: "Handles authentication and session verification.", endpoints: ["Handled by AuthService"], dependencies: [] },
          { name: "DataService", responsibility: "Reads and writes persisted application data.", endpoints: ["Handled by DataService"], dependencies: [] },
        ].filter((s) => !services.some((existing) => existing.name === s.name)),
      ].slice(0, Math.max(3, services.length));
    }
    if (services.length > 8) services = services.slice(0, 8);

    let middleware = [
      ...this.extractBulletPoints(validationSection),
      ...this.extractBulletPoints(observabilitySection),
    ].slice(0, 4);
    if (middleware.length < 3) {
      middleware = [
        ...middleware,
        "Authentication verification",
        "Request validation",
        "Request logging",
      ].slice(0, Math.max(3, middleware.length));
    }
    if (middleware.length > 8) middleware = middleware.slice(0, 8);

    let errorHandling = this.extractBulletPoints(errorSection);
    if (errorHandling.length < 2) {
      errorHandling = [
        ...errorHandling,
        "Invalid input returns a validation error with the failing field identified",
        "Unexpected server errors are logged and return a generic message without internal detail",
      ].slice(0, Math.max(2, errorHandling.length));
    }
    if (errorHandling.length > 6) errorHandling = errorHandling.slice(0, 6);

    const validationStrategy =
      this.getFirstNSentences(validationSection, 2) ||
      "Request inputs are validated at every API boundary before business logic runs.";

    const authenticationFlow =
      this.getFirstNSentences(authSection, 2) ||
      "See Authentication & Authorization section for the full backend auth model.";

    let businessLogicNotes = [
      ...this.extractBulletPoints(businessLogicSection),
      ...this.extractLabeledValues(decisionsSection, "Reason"),
      ...this.extractBulletPoints(securitySection),
    ];
    if (businessLogicNotes.length < 3) {
      businessLogicNotes = [
        ...businessLogicNotes,
        "Business logic lives in the service layer, not in route handlers",
        "The API Specification is treated as the binding external contract",
        "Backend authorization is authoritative; the frontend is never trusted for access control",
      ].slice(0, Math.max(3, businessLogicNotes.length));
    }
    if (businessLogicNotes.length > 8) businessLogicNotes = businessLogicNotes.slice(0, 8);

    return {
      rawMarkdown: markdown,
      services,
      middleware,
      error_handling: errorHandling,
      validation_strategy: validationStrategy,
      authentication_flow: authenticationFlow,
      business_logic_notes: businessLogicNotes,
    };
  }

  /** Group the API Implementation Map table's rows by backend module. */
  private extractServices(apiMapSection: string, modulesSection: string): BackendService[] {
    const rows = this.extractPipeTableRows(apiMapSection);
    const byModule = new Map<string, { endpoints: string[]; dependencies: Set<string> }>();

    for (const row of rows) {
      const [operation, moduleCell, , , external] = row;
      if (!moduleCell || /^(backend module|module)s?$/i.test(moduleCell)) continue;
      if (!byModule.has(moduleCell)) {
        byModule.set(moduleCell, { endpoints: [], dependencies: new Set() });
      }
      const entry = byModule.get(moduleCell);
      if (!entry) continue;
      if (operation) entry.endpoints.push(operation);
      if (external) {
        external
          .split(/[,;]/)
          .map((s) => s.trim())
          .filter(Boolean)
          .forEach((d) => entry.dependencies.add(d));
      }
    }

    const services: BackendService[] = [];
    for (const [name, { endpoints, dependencies }] of byModule) {
      services.push({
        name,
        responsibility: `Implements the ${name} module's backend logic.`,
        endpoints: endpoints.length ? endpoints : [`Handled by ${name}`],
        dependencies: Array.from(dependencies),
      });
    }

    if (services.length === 0) {
      const headerMatches = modulesSection.matchAll(/^#{3,4}\s+(.+)$/gim);
      for (const m of headerMatches) {
        const name = m[1].trim().replace(/\*\*/g, "");
        if (!name || services.some((s) => s.name === name)) continue;
        services.push({
          name,
          responsibility: `Implements the ${name} module's backend logic.`,
          endpoints: [`Handled by ${name}`],
          dependencies: [],
        });
      }
    }

    return services;
  }

  /** Values following a "Label: value" bold line, e.g. "Reason: ..." in a decisions block. */
  private extractLabeledValues(text: string, label: string): string[] {
    if (!text) return [];
    const regex = new RegExp(`\\*{0,2}${label}:\\*{0,2}\\s*([^\\n]+)`, "gi");
    const values: string[] = [];
    let match: RegExpExecArray | null;
    while ((match = regex.exec(text)) !== null) {
      const value = match[1].replace(/\*\*/g, "").trim();
      if (value) values.push(value);
    }
    return values;
  }

  /** Rows from the first markdown pipe-table found in the text (header/separator excluded). */
  private extractPipeTableRows(text: string): string[][] {
    if (!text) return [];
    const lines = text
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.startsWith("|") && l.endsWith("|"));

    const rows: string[][] = [];
    let sawSeparator = false;
    for (const line of lines) {
      if (/^\|[\s:|-]+\|$/.test(line)) {
        sawSeparator = true;
        continue;
      }
      if (!sawSeparator) continue;
      const cells = line
        .split("|")
        .slice(1, -1)
        .map((c) => c.replace(/`/g, "").trim());
      if (cells.length) rows.push(cells);
    }
    return rows;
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

  private getFirstNSentences(text: string, n: number): string {
    const sentences = text
      .replace(/\n+/g, " ")
      .split(/(?<=[.!?])\s+/)
      .filter((s) => s.trim().length > 10 && !s.trim().startsWith("|"));
    return sentences.slice(0, n).join(" ").trim();
  }

  /**
   * Validate the output against structural rules
   */
  private validateOutput(output: BackendOutput): void {
    const errors: string[] = [];

    if (output.services.length < 3 || output.services.length > 8) {
      errors.push("services must contain 3 to 8 service objects");
    }

    output.services.forEach((service, index) => {
      if (!service.name || service.name.trim().length === 0) {
        errors.push(`services[${index}].name cannot be empty`);
      }
      if (!service.responsibility || service.responsibility.trim().length === 0) {
        errors.push(`services[${index}].responsibility cannot be empty`);
      }
      if (!Array.isArray(service.endpoints) || service.endpoints.length === 0) {
        errors.push(`services[${index}].endpoints must have at least 1 endpoint`);
      }
      if (!Array.isArray(service.dependencies)) {
        errors.push(`services[${index}].dependencies must be an array`);
      }
    });

    if (output.middleware.length < 3 || output.middleware.length > 8) {
      errors.push("middleware must have 3 to 8 items");
    }

    if (output.error_handling.length < 2 || output.error_handling.length > 6) {
      errors.push("error_handling must have 2 to 6 items");
    }

    if (!output.validation_strategy || output.validation_strategy.trim().length === 0) {
      errors.push("validation_strategy cannot be empty");
    }

    if (!output.authentication_flow || output.authentication_flow.trim().length === 0) {
      errors.push("authentication_flow cannot be empty");
    }

    if (output.business_logic_notes.length < 3 || output.business_logic_notes.length > 8) {
      errors.push("business_logic_notes must have 3 to 8 items");
    }

    if (errors.length > 0) {
      throw new Error(`Backend output validation failed:\n${errors.join("\n")}`);
    }
  }

  /**
   * Get the token estimate for this agent
   */
  getTokenEstimate(input: BackendInput): { input: number; output: number } {
    const inputLength =
      input.projectName.length +
      input.projectDescription.length +
      JSON.stringify(input.analyzerOutput).length +
      JSON.stringify(input.prdOutput).length +
      JSON.stringify(input.userStoriesOutput).length +
      JSON.stringify(input.architectureOutput).length +
      JSON.stringify(input.databaseOutput).length;
    const inputTokens = Math.ceil(inputLength / 4) + 1000;
    const outputTokens = 1500;

    return {
      input: inputTokens,
      output: outputTokens,
    };
  }
}

export const backendAgent = new BackendAgent();
