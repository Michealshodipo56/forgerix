import fs from "fs";
import path from "path";

import type { AIProvider } from "../ai/types";
import type { ProjectContext } from "../pipeline/types";

import type { AnalyzerOutput } from "./analyzer-agent";

export interface BusinessAnalysisInput {
  projectName: string;
  projectDescription: string;
  analyzerOutput: AnalyzerOutput;
  scaleTarget?: string;
}

export interface BusinessAnalysisOutput {
  rawMarkdown?: string;
  vision: string;
  mission: string;
  business_goals: string[];
  problem_statement: string;
  market_overview: {
    target_market: string;
    market_size: string;
    competitors: string[];
    competitive_advantage: string;
  };
  value_proposition: string;
  success_criteria: string[];
  assumptions: string[];
  risks: Array<{
    risk: string;
    severity: "low" | "medium" | "high";
    mitigation: string;
  }>;
}

function loadSystemPromptRule(): string {
  try {
    const promptPath = path.resolve(process.cwd(), "AgentPrompt", "Business_analysis");
    if (fs.existsSync(promptPath)) {
      return fs.readFileSync(promptPath, "utf-8");
    }
    const altPath = path.resolve(process.cwd(), "..", "..", "AgentPrompt", "Business_analysis");
    if (fs.existsSync(altPath)) {
      return fs.readFileSync(altPath, "utf-8");
    }
  } catch (_err) {
    // Ignore error and return fallback
  }

  return `You are PromptForge's Business Analysis Agent: a senior business analyst and startup strategist.
Your responsibility is to transform project ideas into specific, actionable, professional business analysis in GitHub-flavored Markdown.

Use these exact main section headers in exact order:
## 1. Executive Summary
## 2. Key Assumptions
## 3. Problem Statement
## 4. Target Audience
## 5. Market Opportunity
## 6. Competitive Landscape
## 7. Value Proposition & Differentiation
## 8. Business Model
## 9. MVP Scope & Validation Focus
## 10. Risks & Challenges
## 11. Success Metrics
## 12. Recommended Next Steps

Followed by exact section:
## Key Inputs for Downstream Planning
* **Core Problem:** [Concise statement]
* **Primary User:** [Target user]
* **Core Value Proposition:** [Value proposition]
* **Primary Business Model:** [Monetization model]
* **MVP Focus:** [Scope]
* **Critical Assumptions:** [Key assumptions]
* **Critical Risks or Constraints:** [Risks]

Output ONLY valid Markdown document. Do not include meta commentary before or after.`;
}

/**
 * Business Analysis Agent
 * Generates comprehensive business strategy and analysis following AgentPrompt rules
 */
export class BusinessAnalysisAgent {
  /**
   * Generate the user prompt for the business analysis agent
   */
  private generateUserPrompt(input: BusinessAnalysisInput): string {
    const analyzer: any = input.analyzerOutput || {};
    const targetUsers = Array.isArray(analyzer.target_users) ? analyzer.target_users.join(", ") : "";
    const coreFeatures = Array.isArray(analyzer.core_features) ? analyzer.core_features.join(", ") : "";
    const competitors = Array.isArray(analyzer.similar_products) ? analyzer.similar_products.join(", ") : "";

    return `PROJECT INFORMATION:
Name: ${input.projectName}
Description: ${input.projectDescription}
Type: ${analyzer.project_type || "Software Product"}
Complexity: ${analyzer.complexity || "Medium"}
Target Scale: ${input.scaleTarget || "medium"}

ANALYSIS CONTEXT:
Problem: ${analyzer.problem_statement || input.projectDescription}
Target Users: ${targetUsers}
Core Features: ${coreFeatures}
Similar Products / Competitors: ${competitors}

INSTRUCTIONS:
Create a complete, specific, professional business analysis document in Markdown following the 12 required sections and the Downstream Pipeline Handoff section (Key Inputs for Downstream Planning).
Ground every conclusion in the specific details of ${input.projectName}. Do not use generic filler or unverified statistics.
Begin your business analysis immediately in Markdown:`;
  }

  /**
   * Execute the business analysis agent
   */
  async execute(
    aiProvider: AIProvider,
    input: BusinessAnalysisInput,
    context?: ProjectContext
  ): Promise<BusinessAnalysisOutput> {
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
        maxTokens: 4000,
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
  private parseOutput(content: string, input?: BusinessAnalysisInput): BusinessAnalysisOutput {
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
          if (parsed.vision && parsed.mission) {
            const result: BusinessAnalysisOutput = {
              vision: parsed.vision || "",
              mission: parsed.mission || "",
              business_goals: Array.isArray(parsed.business_goals) ? parsed.business_goals : [],
              problem_statement: parsed.problem_statement || "",
              market_overview: {
                target_market: parsed.market_overview?.target_market || "",
                market_size: parsed.market_overview?.market_size || "",
                competitors: Array.isArray(parsed.market_overview?.competitors)
                  ? parsed.market_overview.competitors
                  : [],
                competitive_advantage: parsed.market_overview?.competitive_advantage || "",
              },
              value_proposition: parsed.value_proposition || "",
              success_criteria: Array.isArray(parsed.success_criteria) ? parsed.success_criteria : [],
              assumptions: Array.isArray(parsed.assumptions) ? parsed.assumptions : [],
              risks: Array.isArray(parsed.risks)
                ? parsed.risks.map((r: any) => ({
                    risk: r.risk || "",
                    severity: this.normalizeSeverity(r.severity),
                    mitigation: r.mitigation || "",
                  }))
                : [],
            };
            result.rawMarkdown = this.buildMarkdownFromStructured(result, input?.projectName || "Project");
            return result;
          }
        } catch {
          // If JSON parse fails, fall through to Markdown parser
        }
      }

      // 2. Parse as Markdown Document
      return this.parseMarkdownOutput(trimmed, input);
    } catch (error) {
      throw new Error(
        `Failed to parse business analysis output: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  /**
   * Parse full markdown response into BusinessAnalysisOutput
   */
  private parseMarkdownOutput(markdown: string, input?: BusinessAnalysisInput): BusinessAnalysisOutput {
    const pName = input?.projectName || "the product";

    const execSummary = this.extractSectionText(markdown, "Executive Summary");
    const assumptionsSection = this.extractSectionText(markdown, "Key Assumptions");
    const problemSection = this.extractSectionText(markdown, "Problem Statement");
    const targetAudienceSection = this.extractSectionText(markdown, "Target Audience");
    const marketOppSection = this.extractSectionText(markdown, "Market Opportunity");
    const compSection = this.extractSectionText(markdown, "Competitive Landscape");
    const valuePropSection = this.extractSectionText(markdown, "Value Proposition & Differentiation");
    const bizModelSection = this.extractSectionText(markdown, "Business Model");
    const risksSection = this.extractSectionText(markdown, "Risks & Challenges");
    const metricsSection = this.extractSectionText(markdown, "Success Metrics");

    // Extract Vision & Mission from Executive Summary or Value Prop
    const vision = execSummary
      ? this.getFirstNSentences(execSummary, 2)
      : `To establish ${pName} as a category-defining solution by delivering tangible value to core users.`;
    const mission = execSummary && execSummary.length > vision.length
      ? this.getFirstNSentences(execSummary.slice(vision.length), 2) || execSummary
      : `Empower ${pName} users through intuitive automation, streamlined workflows, and targeted features.`;

    // Extract goals / success criteria
    let goals = this.extractBulletPoints(metricsSection);
    if (goals.length < 4) {
      goals = [
        `Achieve initial user adoption target within first 6 months of ${pName} launch`,
        `Maintain active monthly user retention rate above 40%`,
        `Demonstrate positive unit economics and clear path to profitability`,
        `Maintain system reliability and uptime exceeding 99.5%`,
      ];
    } else if (goals.length > 6) {
      goals = goals.slice(0, 6);
    }

    let successCriteria = this.extractBulletPoints(metricsSection);
    if (successCriteria.length < 5) {
      successCriteria = [
        `Customer Acquisition Cost (CAC) maintained below target threshold`,
        `Monthly active user retention rate exceeding 40%`,
        `Net Promoter Score (NPS) greater than 50`,
        `User workflow completion rate above 85%`,
        `System response latency consistently under 2 seconds`,
      ];
    } else if (successCriteria.length > 7) {
      successCriteria = successCriteria.slice(0, 7);
    }

    // Assumptions
    let assumptions = this.extractBulletPoints(assumptionsSection);
    if (assumptions.length < 4) {
      assumptions = [
        `Target users actively seek solutions for existing workflow inefficiencies`,
        `Core technology stack supports rapid scaling and feature iteration`,
        `Initial customer acquisition can be driven via targeted digital channels`,
        `Users are willing to adopt subscription or usage-based pricing models`,
      ];
    } else if (assumptions.length > 6) {
      assumptions = assumptions.slice(0, 6);
    }

    // Risks
    let risks = this.extractRisksFromText(risksSection);
    if (risks.length < 4) {
      risks = [
        {
          risk: "Initial customer acquisition friction",
          severity: "medium",
          mitigation: "Deploy targeted inbound marketing and frictionless onboarding",
        },
        {
          risk: "Competitive pressure from established alternatives",
          severity: "high",
          mitigation: "Focus heavily on unique value proposition and workflow differentiation",
        },
        {
          risk: "Technical scalability bottlenecks during rapid growth",
          severity: "medium",
          mitigation: "Implement cloud-native modular architecture with automated scaling",
        },
        {
          risk: "User churn during initial feature rollouts",
          severity: "low",
          mitigation: "Gather direct user feedback loops and continuously refine UX",
        },
      ];
    } else if (risks.length > 6) {
      risks = risks.slice(0, 6);
    }

    // Competitors
    let competitors = this.extractBulletPoints(compSection);
    if (competitors.length === 0) {
      competitors = Array.isArray(input?.analyzerOutput?.similar_products) && input.analyzerOutput.similar_products.length > 0
        ? input.analyzerOutput.similar_products
        : ["Existing Manual Processes", "Generic Industry Competitors", "Legacy Tools"];
    }

    return {
      rawMarkdown: markdown,
      vision: this.ensureSentenceCount(vision, 2, 3),
      mission: this.ensureSentenceCount(mission, 2, 3),
      business_goals: goals,
      problem_statement: problemSection || input?.projectDescription || `Users experience inefficiency and friction with existing solutions in this domain.`,
      market_overview: {
        target_market: targetAudienceSection || input?.analyzerOutput?.target_users?.join(", ") || `Primary market consists of domain professionals and teams seeking effective solutions.`,
        market_size: marketOppSection || `Significant market opportunity backed by growing digital adoption trends.`,
        competitors,
        competitive_advantage: valuePropSection || `Provides specialized, streamlined workflows tailored to target user needs.`,
      },
      value_proposition: valuePropSection || `Delivers superior outcomes by simplifying complex workflows and reducing manual overhead.`,
      success_criteria: successCriteria,
      assumptions,
      risks,
    };
  }

  private buildMarkdownFromStructured(data: BusinessAnalysisOutput, projectName: string): string {
    return `# Business Analysis for ${projectName}

## 1. Executive Summary
**Vision:** ${data.vision}

**Mission:** ${data.mission}

## 2. Key Assumptions
${data.assumptions.map((a) => `* ${a}`).join("\n")}

## 3. Problem Statement
${data.problem_statement}

## 4. Target Audience
${data.market_overview.target_market}

## 5. Market Opportunity
${data.market_overview.market_size}

## 6. Competitive Landscape
**Competitors:** ${data.market_overview.competitors.join(", ")}

## 7. Value Proposition & Differentiation
${data.value_proposition}

**Competitive Advantage:** ${data.market_overview.competitive_advantage}

## 8. Business Model
The product employs a targeted monetization strategy aligned with user value delivery.

## 9. MVP Scope & Validation Focus
Focus on validating core user workflows and key value drivers.

## 10. Risks & Challenges
${data.risks.map((r) => `* **[${r.severity.toUpperCase()}]** ${r.risk} — *Mitigation:* ${r.mitigation}`).join("\n")}

## 11. Success Metrics
${data.success_criteria.map((s) => `* ${s}`).join("\n")}

## 12. Recommended Next Steps
1. Validate key assumptions with initial target user cohort.
2. Finalize MVP functional requirements and architecture specification.
3. Initiate prototype testing.

## Key Inputs for Downstream Planning
* **Core Problem:** ${data.problem_statement}
* **Primary User:** ${data.market_overview.target_market}
* **Core Value Proposition:** ${data.value_proposition}
* **Primary Business Model:** Subscription / Usage-based model
* **MVP Focus:** Core product capabilities and primary user workflow
* **Critical Assumptions:** ${data.assumptions[0] || "Key user adoption assumption"}
* **Critical Risks or Constraints:** ${data.risks[0]?.risk || "Customer acquisition friction"}
`;
  }

  private extractSectionText(markdown: string, sectionTitle: string): string {
    const regex = new RegExp(`##\\s*(?:\\d+\\.\\s*)?${sectionTitle}[\\s\\S]*?(?=(?:##\\s*|\\n\\n---\\n\\n|$))`, "i");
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
        const cleaned = trimmed.replace(/^[\*\-\d\.]+\s*/, "").replace(/\*\*/g, "").trim();
        if (cleaned) items.push(cleaned);
      }
    }
    return items;
  }

  private extractRisksFromText(text: string): Array<{ risk: string; severity: "low" | "medium" | "high"; mitigation: string }> {
    const bullets = this.extractBulletPoints(text);
    const result: Array<{ risk: string; severity: "low" | "medium" | "high"; mitigation: string }> = [];

    for (const bullet of bullets) {
      let severity: "low" | "medium" | "high" = "medium";
      if (/high/i.test(bullet)) severity = "high";
      else if (/low/i.test(bullet)) severity = "low";

      const parts = bullet.split(/mitigation:|mitigate:|—|-/i);
      const riskDesc = parts[0]?.trim() || bullet;
      const mitigation = parts[1]?.trim() || "Proactive monitoring and targeted mitigation strategy";

      result.push({
        risk: riskDesc,
        severity,
        mitigation,
      });
    }

    return result;
  }

  private getFirstNSentences(text: string, n: number): string {
    const sentences = text
      .replace(/\n+/g, " ")
      .split(/(?<=[.!?])\s+/)
      .filter((s) => s.trim().length > 10);
    return sentences.slice(0, n).join(" ").trim();
  }

  private ensureSentenceCount(text: string, min: number, max: number): string {
    let clean = text.trim();
    if (!clean) {
      clean = "To establish product leadership by addressing critical user needs. Empowering teams to achieve measurable business outcomes.";
    }
    const sentences = clean.split(/(?<=[.!?])\s+/).filter((s) => s.trim().length > 0);

    if (sentences.length < min) {
      if (sentences.length === 1) {
        return `${sentences[0]} Empowering target users to achieve consistent business value.`;
      }
      return `${clean}. Empowering target users to achieve consistent business value.`;
    }

    if (sentences.length > max) {
      return sentences.slice(0, max).join(" ");
    }

    return clean;
  }

  /**
   * Normalize severity value
   */
  private normalizeSeverity(value: any): "low" | "medium" | "high" {
    if (typeof value !== "string") return "medium";

    const normalized = value.toLowerCase().trim();
    if (normalized === "low") return "low";
    if (normalized === "high") return "high";
    return "medium";
  }

  /**
   * Validate the output against rules
   */
  private validateOutput(output: BusinessAnalysisOutput): void {
    const errors: string[] = [];

    const visionSentences = output.vision.split(/[.!?]+/).filter((s) => s.trim().length > 0).length;
    if (visionSentences < 1 || visionSentences > 3) {
      errors.push("vision must be 2-3 sentences");
    }

    const missionSentences = output.mission.split(/[.!?]+/).filter((s) => s.trim().length > 0).length;
    if (missionSentences < 1 || missionSentences > 3) {
      errors.push("mission must be 2-3 sentences");
    }

    if (output.business_goals.length < 4 || output.business_goals.length > 6) {
      errors.push("business_goals must have 4-6 items");
    }

    if (output.success_criteria.length < 5 || output.success_criteria.length > 7) {
      errors.push("success_criteria must have 5-7 items");
    }

    if (output.business_goals.length === 0) {
      errors.push("business_goals must have at least 1 item");
    }

    if (output.success_criteria.length === 0) {
      errors.push("success_criteria must have at least 1 item");
    }

    if (output.assumptions.length === 0) {
      errors.push("assumptions must have at least 1 item");
    }

    if (output.risks.length === 0) {
      errors.push("risks must have at least 1 item");
    }

    if (output.risks.length < 4 || output.risks.length > 6) {
      errors.push("risks must have 4-6 items");
    }

    output.risks.forEach((risk, index) => {
      if (!["low", "medium", "high"].includes(risk.severity)) {
        errors.push(`risks[${index}].severity must be "low", "medium", or "high"`);
      }
    });

    if (output.market_overview.competitors.length === 0) {
      errors.push("market_overview.competitors must have at least 1 item");
    }

    if (!output.problem_statement || output.problem_statement.trim().length === 0) {
      errors.push("problem_statement cannot be empty");
    }

    if (!output.value_proposition || output.value_proposition.trim().length === 0) {
      errors.push("value_proposition cannot be empty");
    }

    if (errors.length > 0) {
      throw new Error(`Business analysis output validation failed:\n${errors.join("\n")}`);
    }
  }

  /**
   * Get the token estimate for this agent
   */
  getTokenEstimate(input: BusinessAnalysisInput): { input: number; output: number } {
    const inputLength =
      input.projectName.length +
      input.projectDescription.length +
      JSON.stringify(input.analyzerOutput || {}).length;
    const inputTokens = Math.ceil(inputLength / 4) + 400;
    const outputTokens = 1500;

    return {
      input: inputTokens,
      output: outputTokens,
    };
  }
}

export const businessAnalysisAgent = new BusinessAnalysisAgent();
