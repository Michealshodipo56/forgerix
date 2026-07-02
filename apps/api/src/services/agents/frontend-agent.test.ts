import { describe, it, expect, vi, beforeEach } from "vitest";
import { FrontendAgent } from "./frontend-agent";
import type { AIProvider } from "../ai/types";

describe("FrontendAgent", () => {
  let agent: FrontendAgent;
  let mockAIProvider: AIProvider;

  beforeEach(() => {
    agent = new FrontendAgent();
    mockAIProvider = { name: "test-provider", generate: vi.fn() };
  });

  describe("execute", () => {
    it("should generate valid frontend architecture", async () => {
      const mockResponse = {
        pages: [
          { name: "Home", route: "/", components: ["Header", "Hero"], purpose: "Landing page" },
          { name: "Dashboard", route: "/dashboard", components: ["Sidebar", "ProjectList"], purpose: "User dashboard" },
          { name: "Project", route: "/project/:id", components: ["ProjectHeader", "DocumentList"], purpose: "Project view" },
          { name: "Login", route: "/login", components: ["LoginForm"], purpose: "Authentication" },
          { name: "Register", route: "/register", components: ["RegisterForm"], purpose: "Registration" },
          { name: "Settings", route: "/settings", components: ["SettingsForm"], purpose: "User settings" },
        ],
        components: [
          { name: "Button", type: "Atom", props: ["label", "onClick", "variant"] },
          { name: "Input", type: "Atom", props: ["value", "onChange", "placeholder"] },
          { name: "Card", type: "Molecule", props: ["title", "children"] },
          { name: "Modal", type: "Molecule", props: ["isOpen", "onClose", "children"] },
          { name: "Header", type: "Organism", props: ["user", "onLogout"] },
          { name: "Sidebar", type: "Organism", props: ["items", "activeItem"] },
          { name: "ProjectList", type: "Organism", props: ["projects", "onSelect"] },
          { name: "DocumentList", type: "Organism", props: ["documents"] },
        ],
        state_management: ["Global auth state", "Project state", "Document state", "UI state"],
        routing_strategy: "File-based routing with Next.js App Router",
        styling_approach: "Tailwind CSS with custom design tokens",
        performance_optimizations: ["Code splitting", "Lazy loading", "Image optimization", "Caching"],
      };

      vi.mocked(mockAIProvider.generate).mockResolvedValueOnce({
        content: JSON.stringify(mockResponse),
        usage: { promptTokens: 2000, completionTokens: 1500, totalTokens: 3500 },
      });

      const result = await agent.execute(mockAIProvider, {
        projectName: "Test",
        projectDescription: "Test",
        analyzerOutput: { target_users: ["Devs"], core_features: ["Gen docs"] },
        prdOutput: {},
        userStoriesOutput: { epics: [{ name: "Auth" }], stories: [] },
        architectureOutput: { frontend: { framework: "Next.js" } },
      });

      expect(result.pages).toHaveLength(6);
      expect(result.components).toHaveLength(8);
    });
  });

  describe("getTokenEstimate", () => {
    it("should estimate tokens", () => {
      const estimate = agent.getTokenEstimate({
        projectName: "Test",
        projectDescription: "Test",
        analyzerOutput: {},
        prdOutput: {},
        userStoriesOutput: {},
        architectureOutput: {},
      });
      expect(estimate.input).toBeGreaterThan(100);
      expect(estimate.output).toBe(1500);
    });
  });
});
