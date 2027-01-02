import type { AgentType } from "../pipeline/types";

const handoffLabels: Partial<Record<AgentType, string[]>> = {
  business_analysis: ["Core Problem", "Primary User", "Core Value Proposition", "Primary Business Model", "MVP Focus", "Critical Assumptions", "Critical Risks or Constraints"],
  security: ["Critical Assets & Boundaries", "Priority Findings", "Required Controls", "Security Test Priorities", "Deployment Constraints", "Release Blockers", "Assumptions & Missing Evidence"],
  scalability: ["Workload Assumptions", "Priority Bottlenecks", "Launch Configuration", "Growth Triggers", "Performance Experiments", "Operational Constraints", "Cost Drivers", "Risks & Open Decisions"],
  testing: ["Priority Test Cases", "Fast Checks", "Expensive Checks", "Test Environment & Data", "Release Gates", "Tooling Decisions", "Known Coverage Gaps"],
  devops: ["Deployable Components", "Environment & Secret Boundaries", "Pipeline Stages", "Cost Controls & Paused Work", "Migration & Compatibility Plan", "Release & Recovery Gates", "Operational Ownership", "Open Decisions"],
};

/** Preserve full source evidence whenever a complete, labelled final handoff is unavailable. */
export function planningHandoff(agent: AgentType, value: unknown): string | undefined {
  const raw = typeof value === "string" ? value : (value && typeof value === "object" && "rawMarkdown" in value && typeof value.rawMarkdown === "string" ? value.rawMarkdown : undefined);
  const labels = handoffLabels[agent];
  if (!raw || !labels) return undefined;
  // Ignore headings inside code examples; only take an actual final Markdown section.
  const prose = raw.replace(/^(`{3,}|~{3,})[^\n]*\n[\s\S]*?^\1\s*$/gm, "");
  const matches = [...prose.matchAll(/^## Key Inputs for Downstream Planning\s*$/gm)];
  if (matches.length !== 1 || matches[0].index === undefined) return undefined;
  const section = prose.slice(matches[0].index).trim();
  if (/^## (?!Key Inputs for Downstream Planning)/m.test(section)) return undefined;
  for (const label of labels) {
    const escaped = label.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    // Both Markdown emphasis placements (**Label:** and **Label**:) are common.
    const field = new RegExp(`^\\s*[-*]\\s+(?:\\*\\*)?${escaped}(?::\\*\\*|\\*\\*:|:)\\s*\\S`, "mi");
    if (!field.test(section)) return undefined;
  }
  if (section.length >= raw.length) return undefined;
  return `[Complete downstream planning handoff from ${agent}; full source document stays saved and is not repeated here.]\n${section}`;
}

/** Review documents have one canonical full Markdown source; don't duplicate parsed fields. */
export function canonicalEvidence(value: unknown): unknown {
  if (value && typeof value === "object" && "rawMarkdown" in value && typeof value.rawMarkdown === "string" && value.rawMarkdown.trim()) return value.rawMarkdown;
  return value;
}

export function reviewerEvidence(agent: AgentType, value: unknown): unknown {
  return planningHandoff(agent, value) ?? canonicalEvidence(value);
}

export function reviewPlanEvidence(input: { security?: unknown; scalability?: unknown; testing?: unknown; devops?: unknown }) {
  return Object.fromEntries(Object.entries(input).map(([agent, value]) => [agent, reviewerEvidence(agent as AgentType, value)]));
}
