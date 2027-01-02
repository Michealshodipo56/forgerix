import { describe, expect, it } from "vitest";
import { AGENT_EXECUTION_ORDER, type ProjectContext } from "./types";
import { DIRECT_DOCUMENT_SPECS, directReadyAgents, directMessages, validateDirectMarkdown, DirectCallLimiter } from "./direct-documents";

const context = { projectName: "Tool library", projectDescription: "Members reserve tools.", scaleTarget: "small", techPreferences: { database: "Postgres" }, documents: { analyzer: { rawMarkdown: "Shared decision: no payments." }, prd: { rawMarkdown: "FR-001: reserve a tool." } } } as ProjectContext;

describe("direct document drafting", () => {
  it("uses analysis once, makes thirteen or more drafts ready after it, and waits for validation", () => {
    expect(directReadyAgents(AGENT_EXECUTION_ORDER, [], [])).toEqual(["analyzer"]);
    expect(directReadyAgents(AGENT_EXECUTION_ORDER, [], [], ["analyzer"])).toEqual([]);
    expect(directReadyAgents(AGENT_EXECUTION_ORDER, ["analyzer"], [])).toHaveLength(14);
    expect(directReadyAgents(AGENT_EXECUTION_ORDER, ["analyzer", "prd"], [], ["business_analysis"])).not.toContain("business_analysis");
    expect(directReadyAgents(AGENT_EXECUTION_ORDER, AGENT_EXECUTION_ORDER.slice(0, -2), [], ["prompt_generator"])).toEqual([]);
    expect(directReadyAgents(AGENT_EXECUTION_ORDER, AGENT_EXECUTION_ORDER.slice(0, -2), ["prompt_generator"])).toEqual(["validation"]);
    expect(directReadyAgents(["api"], [], [])).toEqual(["api"]);
  });
  it("emits concise direct Markdown contracts and feeds actual evidence only to the review", () => {
    for (const agent of AGENT_EXECUTION_ORDER) {
      const messages = directMessages(agent, context);
      expect(messages[0].content).toContain("directly as Markdown, not JSON");
      expect(messages[0].content).toContain(DIRECT_DOCUMENT_SPECS[agent].title);
      expect(messages[1].content).toContain(context.projectDescription);
    }
    expect(directMessages("frontend", context)[1].content).toContain("Shared decision: no payments.");
    expect(directMessages("frontend", context)[1].content).not.toContain("FR-001: reserve a tool.");
    expect(directMessages("validation", context)[1].content).toContain("FR-001: reserve a tool.");
    expect(directMessages("validation", context)[1].content).toContain("Not available / not generated");
  });
  it("preserves the exact generated text and rejects incomplete document headings", () => {
    const spec = DIRECT_DOCUMENT_SPECS.prd;
    const markdown = [`# ${spec.title}`, ...spec.sections.map(section => `## ${section}\nSpecific reservation requirements and verification.`)].join("\n\n");
    expect(validateDirectMarkdown("prd", markdown)).toBe(markdown);
    expect(() => validateDirectMarkdown("prd", markdown.replace("## Acceptance Criteria", "## Other"))).toThrow(/Acceptance Criteria/);
    expect(() => validateDirectMarkdown("prd", '{"document":"fake"}')).toThrow(/complete Markdown/);
  });
  it("bounds aggregate provider calls and transfers slots to waiting requests", async () => {
    const limiter = new DirectCallLimiter(2);
    let running = 0; let peak = 0;
    await Promise.all(Array.from({ length: 6 }, (_, i) => limiter.run(async () => {
      peak = Math.max(peak, ++running);
      await new Promise(resolve => setTimeout(resolve, 5 + i));
      running--;
    })));
    expect(peak).toBe(2);
    expect(running).toBe(0);
  });
});
