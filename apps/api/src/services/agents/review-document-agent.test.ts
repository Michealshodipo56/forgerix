import fs from "fs";
import path from "path";
import { afterEach, describe, expect, it, vi } from "vitest";

import type { AIProvider } from "../ai/types";
import { DOCUMENT_RULE_FILES, REVIEW_DOCUMENT_SECTIONS, REVIEW_DOCUMENT_TITLES, requireDocumentRules, type ReviewDocumentAgentType } from "./document-rules";
import * as loader from "./load-agent-prompt";
import { ReviewDocumentAgent } from "./review-document-agent";

const types = ["security", "scalability", "testing", "devops"] as const;
export function completeDocument(type: ReviewDocumentAgentType): string {
  return ["# " + REVIEW_DOCUMENT_TITLES[type], ...REVIEW_DOCUMENT_SECTIONS[type].map((heading, i) =>
    "## " + (i + 1) + ". " + heading + "\nProduct-specific review evidence and recommendations."),
    "## Key Inputs for Downstream Planning\n- Preserve the project scope and unresolved decisions."].join("\n\n");
}

afterEach(() => vi.restoreAllMocks());

describe("file-governed review documents", () => {
  it.each(types)("uses the entire %s rule file, available evidence, and selected model", async (type) => {
    const document = completeDocument(type);
    const generate = vi.fn().mockResolvedValue({ content: document });
    const provider: AIProvider = { name: "mock", generate };
    const agent = new ReviewDocumentAgent(type);
    const upstream = { rawMarkdown: "# PRD\nFR-001: Only the owner may export a project." };
    const result = await agent.execute(provider, {
      projectName: "Private workspace", projectDescription: "Create private product plans",
      documents: { prd: upstream, validation: { rawMarkdown: "FUTURE_DOCUMENT_MUST_NOT_OVERRIDE_UPSTREAM" } }, scaleTarget: "small", techPreferences: { database: "PostgreSQL" },
    }, { aiModel: "chosen-model", generationOptions: { automaticDockerBuilds: "paused" } } as any);
    expect(result.rawMarkdown).toBe(document);
    const [messages, options] = generate.mock.calls[0];
    const rulePath = path.resolve(__dirname, "../../../../../AgentPrompt", DOCUMENT_RULE_FILES[type]!);
    expect(messages[0]).toEqual({ role: "system", content: fs.readFileSync(rulePath, "utf8").trim() });
    expect(messages[1].content).toContain(upstream.rawMarkdown.replace(/\n/g, "\\n"));
    expect(messages[1].content).toContain("PostgreSQL");
    expect(messages[1].content).not.toContain("FUTURE_DOCUMENT_MUST_NOT_OVERRIDE_UPSTREAM");
    expect(messages[1].content).toContain("paused");
    expect(messages[1].content).toContain("Missing upstream documents");
    expect(options.model).toBe("chosen-model");
    expect(options.responseFormat).toBeUndefined();
    expect(generate).toHaveBeenCalledTimes(1);
    // The prose rule contract and the runtime section checks must stay aligned.
    for (const [i, heading] of REVIEW_DOCUMENT_SECTIONS[type].entries()) {
      expect(messages[0].content).toContain("### " + (i + 1) + ". " + heading);
    }
  });

  it.each(types)("rejects an incomplete %s response instead of storing it", async (type) => {
    const provider: AIProvider = { name: "mock", generate: vi.fn().mockResolvedValue({ content: "# Review\nGeneric advice only." }) };
    await expect(new ReviewDocumentAgent(type).execute(provider, {
      projectName: "Product", projectDescription: "A planning tool", documents: {},
    })).rejects.toThrow("required sections");
  });

  it("rejects headings hidden inside a code fence", async () => {
    const provider: AIProvider = { name: "mock", generate: vi.fn().mockResolvedValue({ content: "# Security Review\n\n~~~markdown\n" + completeDocument("security") + "\n~~~" }) };
    await expect(new ReviewDocumentAgent("security").execute(provider, {
      projectName: "Product", projectDescription: "A planning tool", documents: {},
    })).rejects.toThrow("required sections");
  });

  it("rejects an empty section even when all headings are present", async () => {
    const document = completeDocument("testing").replace("Product-specific review evidence and recommendations.", "");
    const provider: AIProvider = { name: "mock", generate: vi.fn().mockResolvedValue({ content: document }) };
    await expect(new ReviewDocumentAgent("testing").execute(provider, {
      projectName: "Product", projectDescription: "A planning tool", documents: {},
    })).rejects.toThrow("empty section");
  });

  it("fails before an AI call when a deployed rule file is missing", async () => {
    vi.spyOn(loader, "loadAgentPrompt").mockReturnValue(null);
    const provider: AIProvider = { name: "mock", generate: vi.fn() };
    await expect(new ReviewDocumentAgent("devops").execute(provider, {
      projectName: "Product", projectDescription: "A planning tool", documents: {},
    })).rejects.toThrow("Required prompt rules unavailable");
    expect(provider.generate).not.toHaveBeenCalled();
    expect(() => requireDocumentRules("devops")).toThrow("DevOps_Pipeline.md");
  });
});
