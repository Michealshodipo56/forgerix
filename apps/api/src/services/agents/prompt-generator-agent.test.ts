import { describe, it, expect, vi, beforeEach } from "vitest";

import type { AIProvider } from "../ai/types";

import { PromptGeneratorAgent } from "./prompt-generator-agent";

const SAMPLE_BLUEPRINT = `# Blueprint: PromptForge MVP

## Objective
Ship a paste-ready Cursor handoff for an AI documentation platform.

## Context
Next.js + Node + PostgreSQL. Honor stack constraints from analysis.

## Constraints
TypeScript strict. No secrets in client. Prefer reversible architecture choices.

## Acceptance Criteria
- [ ] Cursor can implement auth without clarifying questions
- [ ] Plan steps are ≤ 2 hours each
- [ ] Verification includes runnable commands

## Files & Interfaces
- apps/web/src/app/(auth)/login/page.tsx — login UI
- apps/api/src/routes/auth.ts — auth endpoints

## Plan
1. Scaffold auth routes and session middleware
2. Wire login UI to API
3. Add tests for session expiry

## Verification
- Run \`npm test --workspace=apps/api\`
- Manually sign in and confirm session cookie

## Handoff
Execute this blueprint in Cursor; ask before deviating from constraints.
`;

describe("PromptGeneratorAgent", () => {
  let agent: PromptGeneratorAgent;
  let mockAIProvider: AIProvider;

  beforeEach(() => {
    agent = new PromptGeneratorAgent();
    mockAIProvider = { name: "test-provider", generate: vi.fn() };
  });

  describe("execute", () => {
    it("should generate a Cursor blueprint handoff plus supporting prompts", async () => {
      const mockResponse = {
        project_context_summary:
          "AI-powered documentation generator built with Next.js, Node.js, and PostgreSQL.",
        cursor_blueprint: SAMPLE_BLUEPRINT,
        cursor_rules:
          "- Use TypeScript strict\n- Prefer server components\n- Never commit secrets\n- Validate all API inputs",
        coding_prompts: [
          {
            tool: "Cursor IDE",
            purpose: "Full-stack implementation",
            prompt: "Implement the auth flow from the blueprint.",
            context_instructions: [
              "TypeScript types",
              "Error handling",
              "Match existing patterns",
            ],
            best_practices: [
              "Small PRs",
              "Test critical paths",
              "No secret leakage",
            ],
          },
          {
            tool: "Claude/ChatGPT",
            purpose: "Architecture review",
            prompt: "Review the auth architecture for trade-offs.",
            context_instructions: ["Name trade-offs", "Security", "Reversibility"],
            best_practices: ["ADR style", "Two options", "Evidence"],
          },
          {
            tool: "GitHub Copilot",
            purpose: "Boilerplate",
            prompt: "Generate typed API handlers with validation.",
            context_instructions: ["Zod schemas", "REST status codes", "Types"],
            best_practices: ["Fail closed", "Clear errors", "No any"],
          },
          {
            tool: "Code Review",
            purpose: "PR review",
            prompt: "Review this PR against the blueprint acceptance criteria.",
            context_instructions: ["Security", "Tests", "Scope creep"],
            best_practices: ["Constructive", "Evidence", "Checklist"],
          },
        ],
        general_instructions: [
          "TypeScript everywhere",
          "Validate inputs",
          "Write tests for auth",
          "Semantic commits",
          "Document trade-offs",
        ],
        code_style_guidelines: [
          "camelCase vars",
          "PascalCase components",
          "const over let",
          "async/await",
        ],
        debugging_prompts: [
          "Debug this TypeScript error",
          "Why is auth returning 401?",
          "Trace slow DB queries",
          "Find the memory leak",
        ],
        optimization_prompts: [
          "Optimize this React page",
          "Speed up list queries",
          "Reduce bundle size",
          "Add API caching",
        ],
      };

      vi.mocked(mockAIProvider.generate).mockResolvedValueOnce({
        content: JSON.stringify(mockResponse),
        usage: { promptTokens: 2500, completionTokens: 2500, totalTokens: 5000 },
      });

      const result = await agent.execute(mockAIProvider, {
        projectName: "Test",
        projectDescription: "Test",
        analyzerOutput: {},
        architectureOutput: {},
        databaseOutput: {},
        backendOutput: {},
        frontendOutput: {},
        apiOutput: {},
      });

      expect(result.cursor_blueprint).toContain("## Objective");
      expect(result.cursor_rules.length).toBeGreaterThan(0);
      expect(result.coding_prompts).toHaveLength(4);
      expect(result.general_instructions).toHaveLength(5);
      expect(result.debugging_prompts).toHaveLength(4);
    });
  });

  describe("getTokenEstimate", () => {
    it("should estimate tokens", () => {
      const estimate = agent.getTokenEstimate({
        projectName: "Test",
        projectDescription: "Test",
        analyzerOutput: {},
        architectureOutput: {},
        databaseOutput: {},
        backendOutput: {},
        frontendOutput: {},
        apiOutput: {},
      });
      expect(estimate.input).toBe(3200);
      expect(estimate.output).toBe(3200);
    });
  });
});
