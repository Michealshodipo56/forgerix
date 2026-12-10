import { describe, expect, it } from "vitest";

import { summarizeJobProgress } from "./job-progress";
import { AGENT_EXECUTION_ORDER } from "./types";

describe("persisted generation progress", () => {
  it("reports only active documents and never double-counts retries or skipped agents", () => {
    expect(summarizeJobProgress(["analyzer", "devops", "devops", "api"], ["devops", "api", "security"])).toEqual({
      completed: ["devops", "api"],
      progress: 67,
    });
  });

  it("uses the historical full pipeline when a job has no configured selection", () => {
    expect(summarizeJobProgress([]).progress).toBe(0);
    expect(summarizeJobProgress(AGENT_EXECUTION_ORDER, []).progress).toBe(100);
  });
});
