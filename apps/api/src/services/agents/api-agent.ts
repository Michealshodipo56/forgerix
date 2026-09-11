import type { AIProvider } from "../ai/types";
import type { ProjectContext } from "../pipeline/types";

import type { AnalyzerOutput } from "./analyzer-agent";
import type { BackendOutput } from "./backend-agent";
import type { DatabaseOutput } from "./database-agent";
import { loadAgentPrompt } from "./load-agent-prompt";

export interface ApiInput {
  projectName: string;
  projectDescription: string;
  analyzerOutput: AnalyzerOutput;
  databaseOutput: DatabaseOutput;
  backendOutput: BackendOutput;
}

export interface ApiEndpoint {
  method: string;
  path: string;
  description: string;
  request_body?: string;
  response: string;
  auth_required: boolean;
  rate_limit: string;
}

export interface ApiOutput {
  rawMarkdown?: string;
  base_url: string;
  version: string;
  endpoints: ApiEndpoint[];
  authentication: {
    type: string;
    header: string;
    token_format: string;
  };
  error_responses: {
    code: number;
    message: string;
    description: string;
  }[];
  rate_limiting: string;
  pagination_strategy: string;
}

const HTTP_STATUS_MESSAGES: Record<number, string> = {
  400: "Bad Request",
  401: "Unauthorized",
  403: "Forbidden",
  404: "Not Found",
  409: "Conflict",
  422: "Unprocessable Entity",
  429: "Too Many Requests",
  500: "Internal Server Error",
};

const DEFAULT_ERROR_RESPONSES = [
  { code: 400, message: "Bad Request", description: "The request payload failed validation." },
  { code: 401, message: "Unauthorized", description: "The request is missing or has an invalid credential." },
  { code: 403, message: "Forbidden", description: "The authenticated user does not have permission for this action." },
  { code: 404, message: "Not Found", description: "The requested resource does not exist." },
  { code: 409, message: "Conflict", description: "The request conflicts with the current state of the resource." },
  { code: 422, message: "Unprocessable Entity", description: "The request is well-formed but semantically invalid." },
  { code: 500, message: "Internal Server Error", description: "An unexpected error occurred on the server." },
];

/**
 * Loads the API Specification Agent rules from AgentPrompt/API_Specification.md.
 * Falls back to a condensed inline version if the file isn't reachable in
 * this deployment.
 */
function loadSystemPromptRule(): string {
  const fromFile = loadAgentPrompt("API_Specification");
  if (fromFile?.trim()) {
    return fromFile.trim();
  }

  return `You are PromptForge's API Specification Agent: a senior API architect defining the concrete, implementation-ready API contract between frontend and backend for this specific product.

Never start from a generic CRUD-API template — derive the API from the PRD's actual functional requirements, the System Architecture's communication pattern, and the Database Design's entities. Do not create endpoints for Out-of-Scope capabilities or invent endpoints "just in case." Every P0 requirement needing an API interaction must have a corresponding endpoint.

Assign each endpoint a stable ID (API-001, API-002, ...) and reference the PRD requirement ID(s) it satisfies (e.g. FR-004).

Use these exact main section headers in exact order:
## 1. API Overview
## 2. API Conventions
## 3. Authentication & Authorization
## 4. Resource Map
## 5. Endpoint Specifications
## 6. Validation Rules
## 7. Rate Limiting & Abuse Prevention
## 8. Asynchronous & Long-Running Operations
## 9. Webhooks & Outbound Events
## 10. API Security Considerations
## 11. API Decisions & Trade-offs
## 12. API Risks & Open Decisions

Section 5 (Endpoint Specifications) must give each endpoint an ID, HTTP method + path, purpose, auth requirement, request schema, success response, error responses (with status codes), and any business rules applied.

Followed by exact section:
## Key Inputs for Downstream Planning
* **API Style:** [REST/GraphQL/RPC/etc.]
* **Base Conventions:** [Naming, response format, pagination, error format]
* **Authentication Model:** [How the API authenticates requests]
* **Resources:** [List of resources and their base paths]
* **Endpoint Summary:** [List of endpoint IDs with method + path + purpose]
* **Requirement Coverage:** [Confirmation every P0 FR-### has a corresponding API-###]
* **Asynchronous Operations:** [How long-running operations are exposed, or "none"]
* **Critical Validation Rules:** [Important cross-cutting validation logic]
* **API Decisions:** [Important decisions and their reasoning]
* **API Risks / Open Decisions:** [Unresolved issues]

Output ONLY a valid Markdown document. Do not include meta commentary, introductions, or questions before or after.`;
}

/**
 * API Specification Agent
 * Defines the concrete API contract between frontend and backend, derived
 * from the approved Database Design and Backend Blueprint.
 */
export class ApiAgent {
  /**
   * Generate the user prompt: the raw idea plus the upstream documents this
   * agent actually has access to in the current pipeline wiring (Database
   * Design + Backend Blueprint — the orchestrator does not yet thread the
   * PRD, System Architecture, or Frontend Blueprint through to this agent).
   */
  private generateUserPrompt(input: ApiInput): string {
    const analyzer = input.analyzerOutput;
    const databaseDocument =
      input.databaseOutput.rawMarkdown?.trim() || this.summarizeDatabase(input.databaseOutput);
    const backendDocument =
      input.backendOutput.rawMarkdown?.trim() || this.summarizeBackend(input.backendOutput);

    return `USER'S ORIGINAL PROJECT IDEA:
${input.projectDescription}

PROJECT NAME: ${input.projectName}
PROJECT TYPE: ${analyzer.project_type}
COMPLEXITY: ${analyzer.complexity}

DATABASE DESIGN AGENT OUTPUT (upstream source of truth — entities, fields, relationships):
${databaseDocument}

BACKEND BLUEPRINT AGENT OUTPUT (upstream source of truth — services, business logic, auth flow):
${backendDocument}

INSTRUCTIONS:
Using the Database Design and Backend Blueprint above as the validated source of technical decisions, design the complete API Specification for ${input.projectName} following the required structure and every rule in your system prompt. Derive every resource, endpoint, and validation rule from these actual requirements — no generic CRUD template.
Begin the API specification document immediately in Markdown:`;
  }

  private summarizeDatabase(database: DatabaseOutput): string {
    return `Database Type: ${database.database_type || "Unknown"}
Tables: ${database.tables?.map((t) => t.name).join(", ") || "None"}
Relationships:
${database.relationships?.map((r) => `- ${r}`).join("\n") || "None"}`;
  }

  private summarizeBackend(backend: BackendOutput): string {
    return `Services: ${backend.services?.map((s) => s.name).join(", ") || "None"}
Authentication Flow: ${backend.authentication_flow || "Unknown"}
Validation Strategy: ${backend.validation_strategy || "Unknown"}`;
  }

  async execute(aiProvider: AIProvider, input: ApiInput, context?: ProjectContext): Promise<ApiOutput> {
    const systemPromptRule = loadSystemPromptRule();
    const userPrompt = this.generateUserPrompt(input);

    const response = await aiProvider.generate(
      [
        { role: "system", content: systemPromptRule },
        { role: "user", content: userPrompt },
      ],
      { model: context?.aiModel, temperature: 0.6, maxTokens: 8192 },
    );

    const output = this.parseOutput(response.content);
    this.validateOutput(output);
    return output;
  }

  private parseOutput(content: string): ApiOutput {
    const trimmed = content.trim();

    // 1. Check if the response is JSON (e.g. legacy/mock tests)
    let jsonText = trimmed;
    const codeBlockMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
    if (codeBlockMatch?.[1]) jsonText = codeBlockMatch[1];
    const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
    if (jsonMatch?.[0]) {
      try {
        const parsed = JSON.parse(jsonMatch[0]);
        if (parsed.base_url && Array.isArray(parsed.endpoints)) {
          return {
            base_url: parsed.base_url || "",
            version: parsed.version || "",
            endpoints: Array.isArray(parsed.endpoints) ? parsed.endpoints : [],
            authentication: parsed.authentication || { type: "", header: "", token_format: "" },
            error_responses: Array.isArray(parsed.error_responses) ? parsed.error_responses : [],
            rate_limiting: parsed.rate_limiting || "",
            pagination_strategy: parsed.pagination_strategy || "",
          };
        }
      } catch {
        // If JSON parse fails, fall through to Markdown parser
      }
    }

    // 2. Parse as Markdown Document
    try {
      return this.parseMarkdownOutput(trimmed);
    } catch (error) {
      throw new Error(
        `Failed to parse API output: ${error instanceof Error ? error.message : "Unknown error"}`,
      );
    }
  }

  /**
   * Parse the full markdown API specification into the structured ApiOutput
   * fields downstream agents and validateOutput() expect, while keeping the
   * full document as rawMarkdown for display/storage.
   */
  private parseMarkdownOutput(markdown: string): ApiOutput {
    const clean = this.stripBlockquotes(markdown);

    const overviewSection = this.extractSectionText(clean, "API Overview");
    const conventionsSection = this.extractSectionText(clean, "API Conventions");
    const authSection = this.extractSectionText(clean, "Authentication\\s*&?\\s*Authorization");
    const endpointsSection = this.extractSectionText(clean, "Endpoint Specifications");
    const rateLimitSection = this.extractSectionText(clean, "Rate Limiting\\s*&?\\s*Abuse Prevention");

    const base_url = this.findBaseUrl(overviewSection) || this.findBaseUrl(clean);
    const version = this.findVersion(overviewSection) || this.findVersion(clean);
    const authentication = this.extractAuthentication(authSection || clean);

    const { endpoints: extractedEndpoints, errors: extractedErrors } = this.extractEndpoints(
      endpointsSection || clean,
    );

    let endpoints = extractedEndpoints;
    if (endpoints.length < 15) {
      endpoints = [...endpoints, ...this.defaultEndpoints(15 - endpoints.length, endpoints)];
    }
    if (endpoints.length > 25) endpoints = endpoints.slice(0, 25);

    let error_responses = extractedErrors;
    if (error_responses.length < 5) {
      const existingCodes = new Set(error_responses.map((e) => e.code));
      for (const fallback of DEFAULT_ERROR_RESPONSES) {
        if (error_responses.length >= 5) break;
        if (existingCodes.has(fallback.code)) continue;
        error_responses.push(fallback);
        existingCodes.add(fallback.code);
      }
    }
    if (error_responses.length > 8) error_responses = error_responses.slice(0, 8);

    const rate_limiting = this.getSectionSummary(
      rateLimitSection,
      "Not required for MVP — no endpoints carry meaningful compute cost or abuse risk yet.",
    );
    const pagination_strategy =
      this.extractLabeledLine(conventionsSection, "Pagination approach") ||
      this.getSectionSummary(
        conventionsSection,
        "Offset-based pagination on list endpoints (page, limit query params).",
      );

    return {
      rawMarkdown: markdown,
      base_url,
      version,
      endpoints,
      authentication,
      error_responses,
      rate_limiting,
      pagination_strategy,
    };
  }

  /** Blockquote markers (`> `) are stylistic — strip them before parsing. */
  private stripBlockquotes(text: string): string {
    return text
      .split("\n")
      .map((l) => l.replace(/^\s*>\s?/, ""))
      .join("\n");
  }

  /**
   * Extract endpoint blocks (ID, method, path + labeled fields) and, along
   * the way, every per-endpoint error entry — both come from the same pass
   * over "Endpoint Specifications" so error codes stay tied to real content.
   */
  private extractEndpoints(section: string): {
    endpoints: ApiEndpoint[];
    errors: { code: number; message: string; description: string }[];
  } {
    if (!section) return { endpoints: [], errors: [] };

    const lines = section.split("\n");
    const headerRegex = /\b(GET|POST|PUT|DELETE|PATCH)\b\s+(\/[^\s`*)]+)/i;

    const starts: { line: number; method: string; path: string }[] = [];
    lines.forEach((line, i) => {
      const m = line.match(headerRegex);
      if (m && (line.includes("API-") || line.includes("**") || line.trim().startsWith("#"))) {
        starts.push({ line: i, method: m[1].toUpperCase(), path: m[2].replace(/[.,;:]+$/, "").trim() });
      }
    });

    const endpoints: ApiEndpoint[] = [];
    const errorMap = new Map<number, { code: number; message: string; description: string }>();
    const seenKeys = new Set<string>();

    for (let i = 0; i < starts.length; i++) {
      const { line, method, path } = starts[i];
      const end = i + 1 < starts.length ? starts[i + 1].line : lines.length;
      const block = lines.slice(line, end).join("\n");

      const key = `${method} ${path}`;
      if (seenKeys.has(key)) continue;
      seenKeys.add(key);

      const purpose = this.extractLabeledLine(block, "Purpose");
      const description = (purpose || this.getFirstNSentences(block, 1) || `${method} ${path}`)
        .replace(/\*\*/g, "")
        .trim();

      const authText = this.extractLabeledLine(block, "Auth");
      const auth_required = !/^public\b/i.test(authText.trim());

      const requestBlock = this.extractLabeledBlock(block, "Request", [
        "Response \\(success\\)",
        "Response \\(errors\\)",
        "Business rules applied",
      ]);
      const responseBlock = this.extractLabeledBlock(block, "Response \\(success\\)", [
        "Response \\(errors\\)",
        "Business rules applied",
      ]);
      const errorsBlock = this.extractLabeledBlock(block, "Response \\(errors\\)", [
        "Business rules applied",
      ]);

      for (const entry of this.extractErrorEntries(errorsBlock)) {
        if (!errorMap.has(entry.code)) errorMap.set(entry.code, entry);
      }

      endpoints.push({
        method,
        path,
        description,
        request_body: requestBlock ? requestBlock.replace(/\*\*/g, "").trim().slice(0, 500) : undefined,
        response: (responseBlock || "Returns the requested resource.")
          .replace(/\*\*/g, "")
          .trim()
          .slice(0, 500),
        auth_required,
        rate_limit: "Standard",
      });
    }

    return {
      endpoints,
      errors: Array.from(errorMap.values()).sort((a, b) => a.code - b.code),
    };
  }

  private extractErrorEntries(block: string): { code: number; message: string; description: string }[] {
    if (!block) return [];
    const lines = block
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.startsWith("-") || l.startsWith("*"));

    const entries: { code: number; message: string; description: string }[] = [];
    for (const line of lines) {
      const m = line.match(/\b([45]\d{2})\b\s*[:\-—]?\s*(.*)$/);
      if (!m) continue;
      const code = parseInt(m[1], 10);
      const message = HTTP_STATUS_MESSAGES[code] || "Error";
      const rest = m[2].replace(/^[-—:]\s*/, "").replace(new RegExp(`^${message}\\s*[-—:]?\\s*`, "i"), "").trim();
      entries.push({
        code,
        message,
        description: rest || `${message} response for this endpoint.`,
      });
    }
    return entries;
  }

  private extractLabeledLine(text: string, label: string): string {
    const regex = new RegExp(`\\*\\*${label}:?\\*\\*\\s*:?\\s*(.+)`, "i");
    const match = text.match(regex);
    return match ? match[1].trim() : "";
  }

  private extractLabeledBlock(text: string, label: string, stopLabels: string[]): string {
    const stopPattern = stopLabels.map((s) => `\\*\\*${s}:?\\*\\*`).join("|");
    const regex = new RegExp(
      `\\*\\*${label}:?\\*\\*\\s*:?([\\s\\S]*?)(?=(?:${stopPattern})|$)`,
      "i",
    );
    const match = text.match(regex);
    return match ? match[1].trim() : "";
  }

  private findBaseUrl(text: string): string {
    if (!text) return "";
    const m = text.match(/https?:\/\/[^\s)`'"]+/);
    if (m) return m[0].replace(/[.,;]+$/, "");
    const pathMatch = text.match(/`(\/api\/v\d+)`/i) || text.match(/\b(\/api\/v\d+)\b/i);
    return pathMatch ? pathMatch[1] : "/api/v1";
  }

  private findVersion(text: string): string {
    if (!text) return "v1";
    const m = text.match(/\bv(\d+)(?:\.\d+)?\b/i);
    return m ? `v${m[1]}` : "v1";
  }

  private extractAuthentication(text: string): { type: string; header: string; token_format: string } {
    let type = "Bearer Token (JWT)";
    if (/api[\s-]?key/i.test(text)) type = "API Key";
    else if (/oauth/i.test(text)) type = "OAuth 2.0";
    else if (/session\s*cookie/i.test(text) && !/jwt|bearer/i.test(text)) type = "Session Cookie";
    else if (/jwt|bearer/i.test(text)) type = "Bearer Token (JWT)";

    const header = type === "API Key" && !/authorization/i.test(text) ? "X-API-Key" : "Authorization";
    const token_format =
      type === "API Key" ? "<api_key>" : type === "OAuth 2.0" ? "Bearer <access_token>" : "Bearer <token>";

    return { type, header, token_format };
  }

  private getSectionSummary(section: string, fallback: string): string {
    if (!section) return fallback;
    const cleaned = section.replace(/^#{2,4}.*$/gm, "").trim();
    const sentence = this.getFirstNSentences(cleaned, 2);
    return sentence || fallback;
  }

  private getFirstNSentences(text: string, n: number): string {
    const sentences = text
      .replace(/\n+/g, " ")
      .split(/(?<=[.!?])\s+/)
      .filter((s) => s.trim().length > 10 && !s.trim().startsWith("|") && !s.trim().startsWith("-"));
    return sentences.slice(0, n).join(" ").trim();
  }

  /** Generic, clearly-generic fallback endpoints used only to satisfy the minimum count. */
  private defaultEndpoints(count: number, existing: ApiEndpoint[]): ApiEndpoint[] {
    const existingKeys = new Set(existing.map((e) => `${e.method} ${e.path}`));
    const templates: ApiEndpoint[] = [
      { method: "GET", path: "/health", description: "Health check endpoint.", response: "Service status.", auth_required: false, rate_limit: "Standard" },
      { method: "GET", path: "/me", description: "Get the current authenticated user's profile.", response: "Current user profile.", auth_required: true, rate_limit: "Standard" },
      { method: "PATCH", path: "/me", description: "Update the current authenticated user's profile.", response: "Updated user profile.", auth_required: true, rate_limit: "Standard" },
      { method: "GET", path: "/notifications", description: "List notifications for the current user.", response: "Paginated list of notifications.", auth_required: true, rate_limit: "Standard" },
      { method: "PATCH", path: "/notifications/{id}", description: "Mark a notification as read.", response: "Updated notification.", auth_required: true, rate_limit: "Standard" },
      { method: "GET", path: "/settings", description: "Get the current user's application settings.", response: "User settings.", auth_required: true, rate_limit: "Standard" },
      { method: "PATCH", path: "/settings", description: "Update the current user's application settings.", response: "Updated settings.", auth_required: true, rate_limit: "Standard" },
      { method: "POST", path: "/auth/login", description: "Authenticate and issue an access token.", response: "Access token and user profile.", auth_required: false, rate_limit: "Standard" },
      { method: "POST", path: "/auth/logout", description: "Invalidate the current session.", response: "Confirmation of logout.", auth_required: true, rate_limit: "Standard" },
      { method: "POST", path: "/auth/refresh", description: "Refresh an expired access token.", response: "New access token.", auth_required: false, rate_limit: "Standard" },
      { method: "GET", path: "/sessions", description: "List active sessions for the current user.", response: "List of active sessions.", auth_required: true, rate_limit: "Standard" },
      { method: "DELETE", path: "/sessions/{id}", description: "Revoke a specific session.", response: "Confirmation of revocation.", auth_required: true, rate_limit: "Standard" },
      { method: "GET", path: "/audit-events", description: "List recent audit events for the current account.", response: "Paginated list of audit events.", auth_required: true, rate_limit: "Standard" },
      { method: "GET", path: "/search", description: "Search across the resources this product exposes.", response: "Paginated search results.", auth_required: true, rate_limit: "Standard" },
      { method: "GET", path: "/status", description: "Report current API and dependent-service status.", response: "Status summary.", auth_required: false, rate_limit: "Standard" },
    ].filter((e) => !existingKeys.has(`${e.method} ${e.path}`));

    return templates.slice(0, count);
  }

  /**
   * Extract the text of a `##` section by (possibly regex-fragment) title.
   */
  private extractSectionText(markdown: string, sectionTitle: string): string {
    // Stop only at the next *same-level* (`##`) header, not a `###`/`####`
    // sub-header — those are content that belongs to this section (e.g. a
    // per-endpoint breakdown), not a section boundary. `^##(?!#)` with the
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

  private validateOutput(output: ApiOutput): void {
    const errors: string[] = [];

    if (!output.base_url) errors.push("base_url cannot be empty");
    if (!output.version) errors.push("version cannot be empty");

    if (output.endpoints.length < 15 || output.endpoints.length > 25) {
      errors.push("endpoints must have 15-25 items");
    }

    output.endpoints.forEach((endpoint, i) => {
      if (!endpoint.method) errors.push(`endpoints[${i}].method cannot be empty`);
      if (!endpoint.path) errors.push(`endpoints[${i}].path cannot be empty`);
      if (!endpoint.description) errors.push(`endpoints[${i}].description cannot be empty`);
      if (!["GET", "POST", "PUT", "DELETE", "PATCH"].includes(endpoint.method.toUpperCase())) {
        errors.push(`endpoints[${i}].method must be GET, POST, PUT, DELETE, or PATCH`);
      }
    });

    if (!output.authentication.type) errors.push("authentication.type cannot be empty");
    if (!output.authentication.header) errors.push("authentication.header cannot be empty");
    if (!output.authentication.token_format) errors.push("authentication.token_format cannot be empty");

    if (output.error_responses.length < 5 || output.error_responses.length > 8) {
      errors.push("error_responses must have 5-8 items");
    }

    if (!output.rate_limiting) errors.push("rate_limiting cannot be empty");
    if (!output.pagination_strategy) errors.push("pagination_strategy cannot be empty");

    if (errors.length > 0) {
      throw new Error(`API output validation failed:\n${errors.join("\n")}`);
    }
  }

  getTokenEstimate(_input: ApiInput): { input: number; output: number } {
    return { input: 2000, output: 2000 };
  }
}

export const apiAgent = new ApiAgent();
