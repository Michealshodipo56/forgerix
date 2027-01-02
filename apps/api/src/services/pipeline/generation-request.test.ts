import { describe, expect, it } from "vitest";

import { InvalidGenerationSelectionError, planAgents, validateGenerationSelection } from "./agent-plan";
import { generateSchema } from "./generation-request";
import { AGENT_EXECUTION_ORDER, type AgentType } from "./types";

describe("generation selections fail closed", () => {
  it("accepts omitted all-agent selection and valid scoped selections", () => {
    expect(generateSchema.safeParse({}).success).toBe(true);
    expect(generateSchema.safeParse({ enabledAgents: AGENT_EXECUTION_ORDER }).success).toBe(true);
    expect(generateSchema.safeParse({ enabledAgents: ["analyzer", "business_analysis", "prd"] }).success).toBe(true);
    expect(generateSchema.safeParse({ enabledAgents: ["security"], agentModels: { security: "selected-model" } }).success).toBe(true);
  });
  it.each([
    { enabledAgents: [] }, { enabledAgents: ["unknown"] }, { enabledAgents: ["prd", "unknown"] },
    { agentModels: { unknown: "model" } }, { agentModels: { security: " " } }, { aiModel: " " },
  ])("rejects invalid request %j before generation", (body) => {
    expect(generateSchema.safeParse(body).success).toBe(false);
  });
  it("never turns a runtime invalid or empty subset into all agents", () => {
    expect(() => planAgents(["unknown" as AgentType], { analyzer: {} })).toThrow(InvalidGenerationSelectionError);
    expect(() => planAgents([], { analyzer: {} })).toThrow(InvalidGenerationSelectionError);
    expect(() => validateGenerationSelection(["prd"], { unknown: "model" } as Partial<Record<AgentType, string>>)).toThrow(InvalidGenerationSelectionError);
  });
});
