import type { AgentType } from "../pipeline/types";

import { loadAgentPrompt } from "./load-agent-prompt";

export const DOCUMENT_RULE_FILES: Partial<Record<AgentType, string>> = {
  business_analysis: "Business_analysis.md",
  prd: "PRD.md",
  architecture: "System_architecture.md",
  database: "Database_Design.md",
  frontend: "Frontend_Blueprint.md",
  backend: "Backend_Blueprint.md",
  api: "API_Specification.md",
  security: "Security_Review.md",
  scalability: "Scalability_Analysis.md",
  testing: "Testing_Strategy.md",
  devops: "DevOps_Pipeline.md",
};

/** Missing deployed rules must fail visibly rather than silently run a generic prompt. */
export function requireDocumentRules(agent: AgentType): string {
  const file = DOCUMENT_RULE_FILES[agent];
  const rules = file && loadAgentPrompt(file)?.trim();
  if (!rules) throw new Error(`Required prompt rules unavailable for ${agent}: ${file ?? "unconfigured"}`);
  return rules;
}

export const REVIEW_DOCUMENT_SECTIONS = {
  security: [
    "Review Scope & Evidence", "Assets, Actors & Trust Boundaries",
    "Threat Model & Prioritized Findings", "Authentication & Session Security",
    "Authorization & Data Isolation", "Data Protection & Lifecycle",
    "API, Browser & Integration Security", "Infrastructure & Supply Chain Security",
    "Detection, Incident Response & Recovery", "Compliance Applicability & Open Decisions",
    "Release Controls & Verification", "Security Risks & Open Decisions",
  ],
  scalability: [
    "Scalability Overview", "Workload Model & Assumptions", "Critical Paths & Bottlenecks",
    "Database & Storage Growth", "Application & Worker Capacity", "Caching & Content Delivery",
    "External Dependencies & Rate Limits", "Reliability & Failure Isolation",
    "Performance Targets & Measurement", "Validation & Load Experiments",
    "Capacity Stages & Cost Trade-offs", "Scalability Risks & Open Decisions",
  ],
  testing: [
    "Quality Goals & Scope", "Requirement & Risk Coverage", "Test Layers & Tooling",
    "Critical Workflow Scenarios", "API, Data & Integration Verification",
    "Security & Privacy Verification", "UI, Accessibility & Compatibility",
    "Performance & Resilience Verification", "Test Data & Environments",
    "Execution Tiers & Cost Controls", "Release Gates & Defect Handling", "Testing Risks & Open Decisions",
  ],
  devops: [
    "Delivery Overview & Constraints", "Environments & Configuration",
    "Source Control & Release Flow", "Pipeline Stages & Triggers", "Fast Checks & Cost Controls",
    "Build, Artifact & Supply Chain Strategy", "Secrets & Deployment Permissions",
    "Database Migrations & Persistent State", "Deployment & Promotion",
    "Post-Deployment Verification & Rollback", "Observability, Backups & Operations",
    "Implementation Sequence & Open Decisions",
  ],
} as const;

export type ReviewDocumentAgentType = keyof typeof REVIEW_DOCUMENT_SECTIONS;

export const REVIEW_DOCUMENT_TITLES: Record<ReviewDocumentAgentType, string> = {
  security: "Security Review",
  scalability: "Scalability Analysis",
  testing: "Testing Strategy",
  devops: "DevOps Pipeline",
};

export function isReviewDocumentAgent(agent: AgentType): agent is ReviewDocumentAgentType {
  return Object.prototype.hasOwnProperty.call(REVIEW_DOCUMENT_SECTIONS, agent);
}

export function validateReviewDocument(agent: ReviewDocumentAgentType, markdown: string): void {
  // Headings embedded in code examples do not constitute document sections.
  const prose = markdown.replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1\s*$/gm, "");
  const sections = [...prose.matchAll(/^## (.+)\r?$/gm)];
  const expected = [
    ...REVIEW_DOCUMENT_SECTIONS[agent].map((section, index) => `${index + 1}. ${section}`),
    "Key Inputs for Downstream Planning",
  ];
  const title = markdown.split(/\r?\n/, 1)[0];
  if (title !== `# ${REVIEW_DOCUMENT_TITLES[agent]}` || sections.length !== expected.length) {
    throw new Error(`${agent} document must contain its title, all required sections, and downstream handoff`);
  }
  sections.forEach((match, index) => {
    const bodyStart = match.index! + match[0].length;
    const bodyEnd = sections[index + 1]?.index ?? prose.length;
    if (match[1].trim() !== expected[index] || !prose.slice(bodyStart, bodyEnd).trim()) {
      throw new Error(`${agent} document missing or empty section: ${expected[index]}`);
    }
  });
}
