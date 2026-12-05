import { describe, expect, it } from "vitest";

import { planAgents } from "./agent-plan";

describe("generation agent plan", () => {
  it("generates Project Analysis and only the selected document on first run", () => {
    const plan = planAgents(["security"], {});
    expect(plan.enabledAgents).toEqual(["analyzer", "security"]);
  });

  it("reuses Project Analysis and runs only the selected document later", () => {
    const analyzer = { description: "Existing project analysis" };
    const plan = planAgents(["security"], { analyzer });
    expect(plan.enabledAgents).toEqual(["security"]);
    expect(plan.seedDocuments.analyzer).toBe(analyzer);
  });

  it("never generates switched-off prerequisite documents in multi-document runs", () => {
    const plan = planAgents(["prd", "architecture"], {});
    expect(plan.enabledAgents).toEqual(["analyzer", "prd", "architecture"]);
    expect(plan.enabledAgents).not.toContain("business_analysis");
    expect(plan.enabledAgents).not.toContain("user_stories");
  });

  it("preserves existing business analysis and PRD when retrying architecture", () => {
    const prior = { analyzer: { description: "Existing" }, business_analysis: "Business", prd: "Requirements" };
    const plan = planAgents(["architecture"], prior);
    expect(plan.enabledAgents).toEqual(["architecture"]);
    expect(plan.seedDocuments).toEqual(prior);
  });

  it("reuses analysis without adding it to later runs", () => {
    const plan = planAgents(["prd", "architecture"], { analyzer: { description: "Existing" } });
    expect(plan.enabledAgents).toEqual(["prd", "architecture"]);
  });
});
