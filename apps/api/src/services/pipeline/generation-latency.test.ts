import { describe, expect, it } from "vitest";
import { agentScheduler } from "./agent-scheduler";
import { generationBudget } from "./generation-budget";
import { AGENT_DEPENDENCIES, AGENT_EXECUTION_ORDER, type AgentType } from "./types";

describe("verified independent generation stages", () => {
  it("allows only the three proven independent pairs and preserves every review gate", () => {
    const completed: AgentType[] = [];
    const batches: AgentType[][] = [];
    while (completed.length < AGENT_EXECUTION_ORDER.length) {
      const next = agentScheduler.getParallelAgents(completed, []).slice(0, 2);
      expect(next.length).toBeGreaterThan(0);
      for (const agent of next) expect(AGENT_DEPENDENCIES[agent].every(dep => completed.includes(dep))).toBe(true);
      batches.push(next);
      completed.push(...next);
    }
    expect(batches.filter(batch => batch.length === 2)).toEqual([["user_stories", "architecture"], ["frontend", "api"], ["roadmap", "prompt_generator"]]);
    expect(batches).toHaveLength(13);
    expect(completed).toHaveLength(16);
    // Use measured early GLM wall times and illustrative later slow/variable durations.
    const durations: Record<AgentType, number> = { analyzer: 11, business_analysis: 99, prd: 78, user_stories: 196, architecture: 219, database: 85, backend: 65, frontend: 72, api: 50, security: 80, scalability: 90, testing: 95, devops: 70, roadmap: 50, prompt_generator: 100, validation: 95 };
    const serial = Object.values(durations).reduce((sum, value) => sum + value, 0);
    const parallel = batches.reduce((sum, batch) => sum + Math.max(...batch.map(agent => durations[agent])), 0);
    expect(serial - parallel).toBe(296);
    expect(parallel / serial).toBeLessThan(0.82);
  });
  it("sets scale-aware writing guidance without dropping headings, fields or criteria", () => {
    const small = generationBudget("small", "user_stories");
    expect(small).toContain("900–1,400");
    expect(small).toContain("12 distinct stories");
    expect(small).toContain("every required heading, field, acceptance criterion");
    expect(generationBudget("enterprise", "security", true)).toContain("2,500–3,500");
    expect(generationBudget("enterprise", "security", true)).toContain("Previous output was incomplete");
  });
});
