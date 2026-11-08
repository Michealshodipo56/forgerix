import { describe, expect, it } from "vitest";
import { resolveBackendAgents } from "../../../../web/src/lib/agentPipeline";
import { buildGenerationDocs } from "../../../../web/src/lib/generationDocs";
import { planAgents } from "./agent-plan";
import { agentScheduler } from "./agent-scheduler";

describe("review document selection", () => {
  it.each(["security", "scalability", "testing", "devops"] as const)("runs %s without substituting another document or enabling prerequisites", (agent) => {
    expect(resolveBackendAgents([agent])).toEqual([agent]);
    expect(planAgents([agent], { analyzer: {} }).enabledAgents).toEqual([agent]);
    expect(planAgents([agent], {}).enabledAgents).toEqual(["analyzer", agent]);
  });
  it("sequences reviews before delivery and implementation planning", () => {
    const order = agentScheduler.getAllAgents();
    const selected = ["security", "scalability", "testing", "devops", "roadmap"] as const;
    expect(order.filter(x => selected.includes(x as any))).toEqual(selected);
    expect(agentScheduler.getAgentDependencies("devops")).toEqual(["testing"]);
  });
  it.each([
    ["scalability", "scalability_analysis", "Scalability Analysis"],
    ["testing", "testing_strategy", "Testing Strategy"],
    ["devops", "devops_pipeline", "DevOps Pipeline"],
  ])("displays the stored %s document under its own identity", (agent, documentType, title) => {
    const docs = buildGenerationDocs({ enabledAgents: [agent], completedAgents: [agent], failedAgents: [], jobComplete: true,
      apiDocs: [{ id: "doc-1", documentType, title, content: "# " + title + "\nCompleted content" }] as any });
    expect(docs).toHaveLength(1);
    expect(docs[0]).toMatchObject({ agentType: agent, documentType, title, status: "ready" });
  });
});
