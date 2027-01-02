import { describe, expect, it, vi } from "vitest";
import { PromptEnhancerAgent } from "./prompt-enhancer-agent";
import type { AIProvider } from "../ai/types";

describe("prompt generation with synthetic provider response", () => {
  it("sends original brief and selected options and validates structured output", async () => {
    const generate = vi.fn().mockResolvedValue({ content: JSON.stringify({
      enhanced_prompt: "Design a private library checkout tool in TypeScript. Return a clear data model.",
      quality_score: 92,
      improvements_applied: ["Defined output format", "Added context"],
      assumptions: [],
    }) });
    const rawPrompt = "Create a library tool in TypeScript.";
    const result = await new PromptEnhancerAgent().execute({name:"mock",generate} as AIProvider, {
      rawPrompt, level: "Advanced", creativity: 45, targetModel: "test-model",
    }, "selected-model");
    expect(result.enhancedPrompt).toContain("TypeScript");
    expect(result.qualityScore).toBe(92);
    const [messages, options] = generate.mock.calls[0] as Parameters<AIProvider["generate"]>;
    expect(messages[0]?.role).toBe("system");
    expect(messages[1]?.role).toBe("user");
    expect(messages[1]?.content).toContain(rawPrompt);
    expect(options).toMatchObject({ model: "selected-model", responseFormat: "json" });
  });

  it("rejects missing or unusable generated output", async () => {
    const generate = vi.fn().mockResolvedValue({ content: '{"enhanced_prompt":""}' });
    await expect(new PromptEnhancerAgent().execute({name:"mock", generate} as AIProvider, {
      rawPrompt: "Make a small site", level: "Standard", creativity: 20, targetModel: "mock",
    })).rejects.toThrow("validation failed");
  });
});
