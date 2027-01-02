import { describe, expect, it } from "vitest";
import { canonicalEvidence, planningHandoff, reviewerEvidence, reviewPlanEvidence } from "./planning-evidence";

const labels = ["Core Problem", "Primary User", "Core Value Proposition", "Primary Business Model", "MVP Focus", "Critical Assumptions", "Critical Risks or Constraints"];
const source = "# Business Analysis\n" + "Synthetic source evidence.\n".repeat(700) + "\n## Key Inputs for Downstream Planning\n" + labels.map(label => `- **${label}:** Synthetic library decision for ${label}.`).join("\n");

describe("compact upstream evidence without deleting the authoritative documents", () => {
  it("supplies an explicitly labelled complete Business Analysis handoff and retains every required field", () => {
    const handoff = planningHandoff("business_analysis", { rawMarkdown: source });
    expect(handoff).toContain("full source document stays saved");
    expect(handoff!.length).toBeLessThan(source.length / 10);
    for (const label of labels) expect(handoff).toContain(label);
    expect(source).toContain("Synthetic source evidence");
  });
  it("fails back to the full source for incomplete, duplicate, nonfinal or fenced handoffs", () => {
    const missing = source.replace("- **MVP Focus:**", "- **Missing field:**");
    expect(reviewerEvidence("business_analysis", { rawMarkdown: missing })).toBe(missing);
    expect(planningHandoff("business_analysis", source + "\n## Added section\nUnexpected" )).toBeUndefined();
    expect(planningHandoff("business_analysis", source + "\n## Key Inputs for Downstream Planning\nDuplicate")).toBeUndefined();
    expect(planningHandoff("business_analysis", "```md\n" + source + "\n```" )).toBeUndefined();
  });
  it("preserves full primary specification evidence and removes duplicated derived fields for validation", () => {
    const primary = { rawMarkdown: "# PRD\nFR-001 precise behavior", goals: ["Duplicate derived view"] };
    expect(reviewerEvidence("prd", primary)).toBe(primary.rawMarkdown);
    expect(canonicalEvidence(primary)).toBe(primary.rawMarkdown);
    const fallback = { stories: [{ id: "US-001" }] };
    expect(canonicalEvidence(fallback)).toBe(fallback);
    expect(reviewPlanEvidence({ security: { rawMarkdown: "# Complete uncategorized source" } })).toEqual({ security: "# Complete uncategorized source" });
  });
});
