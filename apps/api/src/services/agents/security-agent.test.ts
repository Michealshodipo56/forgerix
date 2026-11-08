import { describe, expect, it, vi } from "vitest";
import type { AIProvider } from "../ai/types";
import { SecurityAgent } from "./security-agent";
import { REVIEW_DOCUMENT_SECTIONS } from "./document-rules";

describe("SecurityAgent entry point", () => {
  it("applies the file rules and retains the complete review for downstream agents", async () => {
    const content = ["# Security Review", ...REVIEW_DOCUMENT_SECTIONS.security.map((h, i) =>
      "## " + (i + 1) + ". " + h + "\nScope-specific controls and verification."),
      "## Key Inputs for Downstream Planning\n- SEC-001: verify private export ownership."].join("\n\n");
    const provider: AIProvider = { name: "mock", generate: vi.fn().mockResolvedValue({ content }) };
    const input = { projectName: "Workspace", projectDescription: "Private project plans", analyzerOutput: {}, prdOutput: { rawMarkdown: "FR-001: Private exports" }, architectureOutput: {}, databaseOutput: {}, backendOutput: {}, apiOutput: {} };
    const output = await new SecurityAgent().execute(provider, input);
    expect(output.rawMarkdown).toBe(content);
    const [messages] = vi.mocked(provider.generate).mock.calls[0];
    expect(messages[0].content).toContain("Security Review Agent — System Prompt");
    expect(messages[1].content).toContain("Private exports");
    expect(new SecurityAgent().getTokenEstimate(input).input).toBeGreaterThan(1000);
  });
});
