import { describe, it, expect } from "vitest";

import {
  enrichDescriptionWithMemory,
  formatMemoryBlock,
  normalizeProjectMemory,
  recallFacts,
  emptyProjectMemory,
  createFactId,
} from "./project-memory";

describe("project-memory", () => {
  it("normalizes empty / invalid input", () => {
    expect(normalizeProjectMemory(null)).toEqual(emptyProjectMemory());
    expect(normalizeProjectMemory({})).toMatchObject({
      schema: 1,
      facts: [],
      constraints: [],
      stack: [],
    });
  });

  it("formats a Ted-style memory block", () => {
    const block = formatMemoryBlock({
      schema: 1,
      facts: [
        {
          id: "abc12345",
          content: "Deploy via docker-compose",
          tags: ["infra"],
          createdAt: 1,
        },
      ],
      constraints: ["No Redis"],
      stack: ["Next.js", "Postgres"],
      preferences: { blueprint_style: "terse" },
    });

    expect(block).toContain("PROJECT MEMORY");
    expect(block).toContain("[stack] Next.js, Postgres");
    expect(block).toContain("[constraint] No Redis");
    expect(block).toContain("[fact:abc12345 tags=infra]");
    expect(block).toContain("[pref:blueprint_style] terse");
  });

  it("recalls facts by keyword overlap", () => {
    const memory = normalizeProjectMemory({
      facts: [
        { id: "1", content: "Stripe for billing", tags: ["payments"], createdAt: 2 },
        { id: "2", content: "Uses docker-compose", tags: ["infra"], createdAt: 1 },
      ],
    });
    const hits = recallFacts(memory, "stripe payments", 5);
    expect(hits[0]?.content).toContain("Stripe");
  });

  it("enriches description with memory appendix", () => {
    const enriched = enrichDescriptionWithMemory("Build a SaaS", {
      schema: 1,
      facts: [
        {
          id: createFactId(),
          content: "Must support SSO",
          tags: ["auth"],
          createdAt: Date.now(),
        },
      ],
      constraints: [],
      stack: [],
      preferences: {},
    });
    expect(enriched).toContain("Build a SaaS");
    expect(enriched).toContain("Must support SSO");
  });
});
