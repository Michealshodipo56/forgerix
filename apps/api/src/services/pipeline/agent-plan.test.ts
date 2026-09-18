import { describe, expect, it } from "vitest";

import { planAgents } from "./agent-plan";

describe("generation agent plan", () => {
  it("generates Project Analysis and only the selected document on first run", () => {
    const plan = planAgents(["security"], {});
    expect(plan.enabledAgents).toEqual(["security", "analyzer"]);
    expect(plan.focusedDocument).toBe("security");
  });

  it("reuses Project Analysis and runs only the selected document later", () => {
    const analyzer = { description: "Existing project analysis" };
    const plan = planAgents(["security"], { analyzer });
    expect(plan.enabledAgents).toEqual(["security"]);
    expect(plan.seedDocuments.analyzer).toBe(analyzer);
  });

  it("keeps dependency expansion for multi-document runs", () => {
    const plan = planAgents(["prd", "architecture"], {});
    expect(plan.enabledAgents).toContain("business_analysis");
    expect(plan.enabledAgents).toContain("user_stories");
    expect(plan.focusedDocument).toBeUndefined();
  });
});
