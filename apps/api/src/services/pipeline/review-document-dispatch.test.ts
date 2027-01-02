import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ generate: vi.fn(), createExecution: vi.fn(), updateExecution: vi.fn() }));
vi.mock("drizzle-orm", () => ({ eq: vi.fn() }));
vi.mock("../../db", () => ({ db: {} }));
vi.mock("../../db/schema", () => ({ projects: {} }));
vi.mock("../agents", () => ({}));
vi.mock("../ai/unified-catalog", () => ({
  resolveModelSelection: (_userId: string, selection?: string) => Promise.resolve({
    provider: "mock",
    model: selection ?? "default-model",
    aiProvider: { name: "mock", generate: mocks.generate },
  }),
}));
vi.mock("../billing", () => ({ billingService: {} }));
vi.mock("../documents", () => ({ documentStore: {} }));
vi.mock("../settings", () => ({ settingsService: { getUserAIProviders: () => Promise.resolve([]) } }));
vi.mock("./queue-manager", () => ({ queueManager: { getJob: () => Promise.resolve({ status: "running" }) } }));
vi.mock("./context-builder", () => ({ contextBuilder: {} }));
vi.mock("./agent-execution-tracker", () => ({ agentExecutionTracker: { createExecution: mocks.createExecution, updateExecution: mocks.updateExecution } }));
import { PipelineOrchestrator } from "./orchestrator";
import { AGENT_EXECUTION_ORDER, type AgentType, type ProjectContext } from "./types";
import type { AIMessage, AIGenerateOptions } from "../ai/types";
import { REVIEW_DOCUMENT_SECTIONS, REVIEW_DOCUMENT_TITLES, requireDocumentRules } from "../agents/document-rules";
import * as loader from "../agents/load-agent-prompt";

type TestAgentResult = { success: boolean; data?: { rawMarkdown: string }; errors?: string[]; tokensUsed?: number };
const execute = (context: ProjectContext, agent: AgentType): Promise<TestAgentResult> =>
  (new PipelineOrchestrator() as unknown as { executeAgent(job: string, context: ProjectContext, agent: AgentType): Promise<TestAgentResult> }).executeAgent("job", context, agent);

beforeEach(() => {
  vi.clearAllMocks();
  mocks.createExecution.mockResolvedValue({ id: "execution" });
  mocks.updateExecution.mockResolvedValue(undefined);
});
afterEach(() => vi.restoreAllMocks());

describe("review document pipeline dispatch", () => {
  for (const complete of [false, true]) {
    it.each(["security", "scalability", "testing", "devops"] as const)(
      "uses the %s specialist rules with " + (complete ? "all" : "missing") + " prerequisites", async (agent) => {
        const markdown = ["# " + REVIEW_DOCUMENT_TITLES[agent], ...REVIEW_DOCUMENT_SECTIONS[agent].map((heading, i) =>
          "## " + (i + 1) + ". " + heading + "\nSpecific controls and verification for the supplied project."),
          "## Key Inputs for Downstream Planning\n- Keep the scope boundary."].join("\n\n");
        mocks.generate.mockResolvedValue({ content: markdown, usage: { promptTokens: 5, completionTokens: 7, totalTokens: 12 } });
        const documents = complete ? Object.fromEntries(AGENT_EXECUTION_ORDER.map(key => [key, { rawMarkdown: "# Prior project evidence" }])) : {};
        const context = { userId: "user", projectId: "project", projectName: "Private workspace", projectDescription: "A private product planning tool", techPreferences: {}, scaleTarget: "small", aiProvider: "mock", aiModel: "default-model", agentModels: { [agent]: "selected-model" }, documents, metadata: {} } as ProjectContext;
        const result = await execute(context, agent);
        expect(result.success).toBe(true);
        expect(result.data?.rawMarkdown).toBe(markdown);
        expect(result.tokensUsed).toBe(12);
        const [messages, options] = mocks.generate.mock.calls[0] as [AIMessage[], AIGenerateOptions];
        expect(messages[0].content.startsWith(requireDocumentRules(agent) + "\n\nDOCUMENT OUTPUT BUDGET")).toBe(true);
        expect(messages[0].content).toContain("Retain every required heading");
        expect(options.model).toBe("selected-model");
        expect(mocks.generate).toHaveBeenCalledTimes(1);
      },
    );
  }
  it("fails immediately with a deployment message when the rule file is unavailable", async () => {
    vi.spyOn(loader, "loadAgentPrompt").mockReturnValue(null);
    const context = { userId: "user", projectName: "Workspace", projectDescription: "Private plans", techPreferences: {}, aiProvider: "mock", documents: {}, metadata: {} } as ProjectContext;
    const result = await execute(context, "devops");
    expect(result.success).toBe(false);
    expect(result.errors?.[0]).toContain("rules are missing from this deployment");
    expect(mocks.generate).not.toHaveBeenCalled();
    expect(mocks.createExecution).toHaveBeenCalledTimes(1);
  });
});
