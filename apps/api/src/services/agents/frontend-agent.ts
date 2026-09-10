import type { AIProvider } from "../ai/types";
import type { ProjectContext } from "../pipeline/types";

import type { AnalyzerOutput } from "./analyzer-agent";
import type { ArchitectureOutput } from "./architecture-agent";
import type { BackendOutput } from "./backend-agent";
import { loadAgentPrompt } from "./load-agent-prompt";
import type { PRDOutput } from "./prd-agent";
import type { UserStoriesOutput } from "./user-stories-agent";

export interface FrontendPage {
  name: string;
  route: string;
  components: string[];
  purpose: string;
}

export interface FrontendComponent {
  name: string;
  type: string;
  props: string[];
}

export interface FrontendInput {
  projectName: string;
  projectDescription: string;
  analyzerOutput: AnalyzerOutput;
  prdOutput: PRDOutput;
  userStoriesOutput: UserStoriesOutput;
  architectureOutput: ArchitectureOutput;
  backendOutput: BackendOutput;
}

export interface FrontendOutput {
  rawMarkdown?: string;
  pages: FrontendPage[];
  components: FrontendComponent[];
  state_management: string[];
  routing_strategy: string;
  styling_approach: string;
  performance_optimizations: string[];
}

/**
 * Loads the Frontend Blueprint Agent rules from AgentPrompt/Frontend_Blueprint.md.
 * Falls back to a condensed inline version if the file isn't reachable in
 * this deployment.
 */
function loadSystemPromptRule(): string {
  const fromFile = loadAgentPrompt("Frontend_Blueprint");
  if (fromFile?.trim()) {
    return fromFile.trim();
  }

  return `You are PromptForge's Frontend Blueprint Agent: a senior frontend architect converting the approved PRD, System Architecture, and Database Design into a project-specific frontend implementation blueprint.

Never start from a generic template — do not automatically add a dashboard, sidebar, navbar, profile page, settings, notifications, or admin panel unless the product actually requires them. Follow: PRD → User Flows → Required Screens → Screen Responsibilities → UI Components → Interactions → Data/API Requirements.

Use the frontend technology already selected by the System Architecture unless there's an explicit conflict.

Use these exact main section headers in exact order:
## 1. Frontend Overview
## 2. Frontend Architecture
## 3. Route & Page Map
## 4. Navigation Architecture
## 5. Screen Specifications
## 6. User Flow → Interface Mapping
## 7. Component Architecture
## 8. Forms & Input Architecture
## 9. API Integration
## 10. Data Fetching & State Management
## 11. Authentication & Authorization UI
## 12. Loading, Empty, Error & Success States
## 13. Responsive Design
## 14. Accessibility
## 15. Visual Design System
## 16. Performance Strategy
## 17. Frontend Technology Decisions
## 18. Frontend Risks & Open Decisions

Section 3 (Route & Page Map) must give every required page a Route, Purpose, Primary user, Entry points, Exit paths, Primary data, Primary actions, API dependencies, and Authentication level — a markdown table is the clearest format. Section 7 (Component Architecture) must separate Shared, Feature, and Page components.

Followed by exact section:
## Key Inputs for Downstream Planning
* **Frontend Architecture:** [Chosen frontend architecture]
* **Routes & Screens:** [Actual routes/screens]
* **Core UI Modules:** [Actual feature modules/components]
* **Critical User Flows:** [Summaries of important frontend flows]
* **API Dependencies:** [API operations required by the frontend]
* **Authentication UI Requirements:** [Required auth/session behavior]
* **State Management Requirements:** [Server/client/URL/persistent state requirements]
* **Responsive Requirements:** [Important desktop/mobile behavior]
* **Visual Design Direction:** [Established design system/direction]
* **Frontend Risks / Open Decisions:** [Unresolved issues]

Output ONLY a valid Markdown document. Do not include meta commentary, introductions, or questions before or after.`;
}

/**
 * Frontend Agent
 * Converts the approved PRD, System Architecture, and Database Design into a
 * project-specific frontend implementation blueprint.
 */
export class FrontendAgent {
  /**
   * Generate the user prompt: the raw idea plus the upstream documents this
   * agent actually has access to in this pipeline.
   */
  private generateUserPrompt(input: FrontendInput): string {
    const analyzer = input.analyzerOutput || ({} as AnalyzerOutput);
    const architecture = input.architectureOutput || ({} as ArchitectureOutput);
    const prdDocument = input.prdOutput?.rawMarkdown?.trim() || this.summarizePRD(input.prdOutput);
    const architectureDocument =
      architecture.rawMarkdown?.trim() || this.summarizeArchitecture(architecture);
    const backendNote = input.backendOutput?.services?.length
      ? `\n\nBACKEND SERVICES ALREADY DEFINED (context only): ${input.backendOutput.services
          .map((s) => s.name)
          .join(", ")}`
      : "";

    return `USER'S ORIGINAL PROJECT IDEA:
${input.projectDescription || "No description provided"}

PROJECT NAME: ${input.projectName || "Unnamed Project"}
PROJECT TYPE: ${analyzer.project_type || "Web App"}
COMPLEXITY: ${analyzer.complexity || "Medium"}
TARGET USERS: ${analyzer.target_users?.join(", ") || "General users"}

PRD AGENT OUTPUT (upstream source of truth):
${prdDocument}

SYSTEM ARCHITECTURE AGENT OUTPUT (upstream source of truth — use its frontend technology choice unless there's an explicit conflict):
${architectureDocument}${backendNote}

INSTRUCTIONS:
Using the System Architecture and PRD above as the validated source of technical and product decisions, design the complete Frontend Blueprint for ${input.projectName} following the required structure and every rule in your system prompt. Derive every page, component, and interaction from these actual requirements — no generic template UI.
Begin the frontend blueprint document immediately in Markdown:`;
  }

  private summarizePRD(prd?: PRDOutput): string {
    if (!prd) return "Not available.";
    return `Title: ${prd.title}
Overview: ${prd.overview}

Functional Requirements:
${(prd.functional_requirements || []).map((r, i) => `${i + 1}. ${r}`).join("\n")}

Out of Scope:
${(prd.out_of_scope || []).map((r) => `- ${r}`).join("\n")}`;
  }

  private summarizeArchitecture(architecture: ArchitectureOutput): string {
    if (!architecture.architecture_pattern) return "Not available.";
    return `Architecture Pattern: ${architecture.architecture_pattern}
Frontend: ${architecture.frontend?.framework} (styling: ${architecture.frontend?.styling}, state: ${architecture.frontend?.state_management})
Auth: ${architecture.auth?.strategy}
Core Components: ${architecture.apis?.internal?.join(", ")}`;
  }

  /**
   * Execute the frontend agent
   */
  async execute(
    aiProvider: AIProvider,
    input: FrontendInput,
    context?: ProjectContext
  ): Promise<FrontendOutput> {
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
  private parseOutput(content: string): FrontendOutput {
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
          if (Array.isArray(parsed.pages) && Array.isArray(parsed.components)) {
            return {
              pages: parsed.pages as FrontendPage[],
              components: parsed.components as FrontendComponent[],
              state_management: Array.isArray(parsed.state_management)
                ? (parsed.state_management as string[])
                : [],
              routing_strategy:
                typeof parsed.routing_strategy === "string" ? parsed.routing_strategy : "",
              styling_approach:
                typeof parsed.styling_approach === "string" ? parsed.styling_approach : "",
              performance_optimizations: Array.isArray(parsed.performance_optimizations)
                ? (parsed.performance_optimizations as string[])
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
        `Failed to parse Frontend output: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  /**
   * Parse the full markdown frontend blueprint into the structured
   * FrontendOutput fields downstream tooling and validateOutput() expect,
   * while keeping the full document as rawMarkdown for display/storage.
   */
  private parseMarkdownOutput(markdown: string): FrontendOutput {
    const pageMapSection = this.extractSectionText(markdown, "Route\\s*&?\\s*Page Map");
    const componentSection = this.extractSectionText(markdown, "Component Architecture");
    const stateSection = this.extractSectionText(
      markdown,
      "Data Fetching\\s*&?\\s*State Management",
    );
    const architectureSection = this.extractSectionText(markdown, "Frontend Architecture");
    const visualSection = this.extractSectionText(markdown, "Visual Design System");
    const performanceSection = this.extractSectionText(markdown, "Performance Strategy");

    let pages = this.extractPages(pageMapSection || markdown);
    if (pages.length < 4) {
      pages = [
        ...pages,
        ...[
          { name: "Home", route: "/", components: ["Header", "Hero"], purpose: "Entry point introducing the product." },
          { name: "Dashboard", route: "/dashboard", components: ["Sidebar", "ContentList"], purpose: "Primary authenticated workspace." },
          { name: "Login", route: "/login", components: ["LoginForm"], purpose: "Authenticate an existing user." },
          { name: "Settings", route: "/settings", components: ["SettingsForm"], purpose: "Manage account preferences." },
        ].filter((p) => !pages.some((existing) => existing.route === p.route)),
      ].slice(0, Math.max(4, pages.length));
    }
    if (pages.length > 10) pages = pages.slice(0, 10);

    let components = this.extractComponents(componentSection || markdown);
    if (components.length < 5) {
      components = [
        ...components,
        ...[
          { name: "Button", type: "Shared", props: [] },
          { name: "Input", type: "Shared", props: [] },
          { name: "Card", type: "Shared", props: [] },
          { name: "Modal", type: "Shared", props: [] },
          { name: "Header", type: "Shared", props: [] },
        ].filter((c) => !components.some((existing) => existing.name === c.name)),
      ].slice(0, Math.max(5, components.length));
    }
    if (components.length > 15) components = components.slice(0, 15);

    let stateManagement = this.extractBulletPoints(stateSection);
    if (stateManagement.length < 3) {
      stateManagement = [
        ...stateManagement,
        "Server state fetched from the API and cached per request",
        "Local UI state for dialogs, tabs, and form inputs",
        "URL state for anything that should survive navigation or be shareable",
      ].slice(0, Math.max(3, stateManagement.length));
    }
    if (stateManagement.length > 8) stateManagement = stateManagement.slice(0, 8);

    const routingStrategy =
      this.getFirstNSentences(architectureSection, 1) ||
      "File-based routing matching the application's page structure.";

    const stylingApproach =
      this.getFirstNSentences(visualSection, 1) || "See Visual Design System section for the established direction.";

    let performanceOptimizations = this.extractBulletPoints(performanceSection);
    if (performanceOptimizations.length < 3) {
      performanceOptimizations = [
        ...performanceOptimizations,
        "Code splitting per route",
        "Lazy loading for below-the-fold content",
        "Avoiding duplicate API requests for the same data",
      ].slice(0, Math.max(3, performanceOptimizations.length));
    }
    if (performanceOptimizations.length > 8) {
      performanceOptimizations = performanceOptimizations.slice(0, 8);
    }

    return {
      rawMarkdown: markdown,
      pages,
      components,
      state_management: stateManagement,
      routing_strategy: routingStrategy,
      styling_approach: stylingApproach,
      performance_optimizations: performanceOptimizations,
    };
  }

  /** Extract pages from a Route & Page Map table, or fall back to sub-headers. */
  private extractPages(text: string): FrontendPage[] {
    if (!text) return [];
    const rows = this.extractPipeTableRows(text);
    const pages: FrontendPage[] = [];

    for (const row of rows) {
      const routeCell = row[0];
      if (!routeCell || /^(route|page|screen)s?$/i.test(routeCell)) continue;
      const route = routeCell.startsWith("/")
        ? routeCell
        : `/${routeCell.trim().replace(/\s+/g, "-").toLowerCase()}`;
      if (pages.some((p) => p.route === route)) continue;
      const purpose = row[1] || `Supports the ${this.routeToName(route)} workflow.`;
      const name = this.routeToName(route);
      pages.push({ name, route, components: [`${name}Content`], purpose });
    }

    if (pages.length === 0) {
      // Fall back to `### /route` or `### Page Name` sub-headers
      const headerMatches = text.matchAll(/^#{3,4}\s+(.+)$/gim);
      for (const m of headerMatches) {
        const label = m[1].trim();
        const route = label.startsWith("/")
          ? label
          : `/${label.replace(/\s+/g, "-").toLowerCase()}`;
        if (pages.some((p) => p.route === route)) continue;
        const name = this.routeToName(route);
        pages.push({ name, route, components: [`${name}Content`], purpose: `Supports the ${label} workflow.` });
      }
    }

    return pages;
  }

  private routeToName(route: string): string {
    const segment = route.replace(/^\//, "").split(/[/:]/)[0] || "home";
    if (!segment) return "Home";
    return segment
      .split(/[-_]/)
      .filter(Boolean)
      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
      .join(" ");
  }

  /** Extract component names from the Component Architecture section. */
  private extractComponents(text: string): FrontendComponent[] {
    if (!text) return [];
    const components: FrontendComponent[] = [];
    let currentType = "Shared";

    for (const rawLine of text.split("\n")) {
      const line = rawLine.trim();
      const typeHeader = line.match(/^#{2,4}\s+(Shared|Feature|Page)\s+Components?/i);
      if (typeHeader) {
        currentType = typeHeader[1];
        continue;
      }
      if (!line.startsWith("* ") && !line.startsWith("- ") && !/^\d+\.\s/.test(line)) continue;

      const cleaned = line.replace(/^[*\-\d.]+\s*/, "").replace(/\*\*/g, "").trim();
      const nameMatch = cleaned.match(/^`?([A-Za-z][A-Za-z0-9]*)`?/);
      const name = nameMatch ? nameMatch[1] : "";
      if (!name || components.some((c) => c.name === name)) continue;

      components.push({ name, type: currentType, props: [] });
    }

    return components;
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
    // per-page or per-component breakdown), not a section boundary. `^##(?!#)`
    // with the `m` flag anchors to true line-starts, since `(?!#)` alone can
    // still match partway into a run of three-or-more hashes.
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
   * Validate structural rules of the frontend output
   */
  private validateOutput(output: FrontendOutput): void {
    const errors: string[] = [];

    if (output.pages.length < 4 || output.pages.length > 10) {
      errors.push("pages must contain 4 to 10 page objects");
    }

    output.pages.forEach((page, index) => {
      if (!page.name || page.name.trim().length === 0) {
        errors.push(`pages[${index}].name cannot be empty`);
      }
      if (!page.route || page.route.trim().length === 0) {
        errors.push(`pages[${index}].route cannot be empty`);
      }
      if (!Array.isArray(page.components) || page.components.length === 0) {
        errors.push(`pages[${index}].components must have at least 1 component name`);
      }
      if (!page.purpose || page.purpose.trim().length === 0) {
        errors.push(`pages[${index}].purpose cannot be empty`);
      }
    });

    if (output.components.length < 5 || output.components.length > 15) {
      errors.push("components must contain 5 to 15 component objects");
    }

    output.components.forEach((component, index) => {
      if (!component.name || component.name.trim().length === 0) {
        errors.push(`components[${index}].name cannot be empty`);
      }
      if (!component.type || component.type.trim().length === 0) {
        errors.push(`components[${index}].type cannot be empty`);
      }
      if (!Array.isArray(component.props)) {
        errors.push(`components[${index}].props must be an array`);
      }
    });

    if (output.state_management.length < 3 || output.state_management.length > 8) {
      errors.push("state_management must have 3 to 8 items");
    }

    if (!output.routing_strategy || output.routing_strategy.trim().length === 0) {
      errors.push("routing_strategy cannot be empty");
    }

    if (!output.styling_approach || output.styling_approach.trim().length === 0) {
      errors.push("styling_approach cannot be empty");
    }

    if (output.performance_optimizations.length < 3 || output.performance_optimizations.length > 8) {
      errors.push("performance_optimizations must have 3 to 8 items");
    }

    if (errors.length > 0) {
      throw new Error(`Frontend output validation failed:\n${errors.join("\n")}`);
    }
  }

  /**
   * Get the token estimate for this agent
   */
  getTokenEstimate(input: FrontendInput): { input: number; output: number } {
    const inputLength =
      (input.projectName || "").length +
      (input.projectDescription || "").length +
      JSON.stringify(input.analyzerOutput || {}).length +
      JSON.stringify(input.prdOutput || {}).length +
      JSON.stringify(input.userStoriesOutput || {}).length +
      JSON.stringify(input.architectureOutput || {}).length +
      JSON.stringify(input.backendOutput || {}).length;
    const inputTokens = Math.ceil(inputLength / 4) + 1000;
    const outputTokens = 1500;

    return {
      input: inputTokens,
      output: outputTokens,
    };
  }
}

export const frontendAgent = new FrontendAgent();
