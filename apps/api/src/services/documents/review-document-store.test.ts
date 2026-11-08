import { describe, expect, it, vi } from "vitest";
vi.mock("../../db", () => ({ db: {} }));
vi.mock("../../db/schema", () => ({ documents: {} }));
import { DocumentStore } from "./document-store";

describe("review document storage", () => {
  it.each([
    ["security", "security_spec", "Security Review"],
    ["scalability", "scalability_analysis", "Scalability Analysis"],
    ["testing", "testing_strategy", "Testing Strategy"],
    ["devops", "devops_pipeline", "DevOps Pipeline"],
  ] as const)("stores the full %s Markdown under its distinct document type", async (agent, documentType, title) => {
    const store = new DocumentStore();
    const save = vi.spyOn(store, "storeDocument").mockResolvedValue({ id: "document" } as any);
    const rawMarkdown = "# " + title + "\n\n## Key Inputs for Downstream Planning\n- Preserve this exact handoff.";
    await store.storeAgentOutput("project", agent, { rawMarkdown }, "job");
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ documentType, title, content: rawMarkdown, metadata: expect.objectContaining({ agentType: agent }) }));
  });
});
