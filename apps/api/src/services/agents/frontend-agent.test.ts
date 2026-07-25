import { beforeEach, describe, expect, it, vi } from "vitest";

import type { AIProvider } from "../ai/types";

import type { AnalyzerOutput } from "./analyzer-agent";
import type { ArchitectureOutput } from "./architecture-agent";
import type { BackendOutput } from "./backend-agent";
import { FrontendAgent } from "./frontend-agent";
import type { PRDOutput } from "./prd-agent";
import type { UserStoriesOutput } from "./user-stories-agent";

describe("FrontendAgent", () => {
  let agent: FrontendAgent;
  let mockAIProvider: AIProvider;

  const mockAnalyzerOutput: AnalyzerOutput = {
    project_type: "SaaS",
    description: "AI documentation generator",
    problem_statement: "Developers waste time on documentation",
    target_users: ["Developers", "Product Managers"],
    core_features: ["Generate PRDs", "Create architecture", "Export documents"],
    similar_products: ["Notion AI"],
    complexity: "high",
    tech_suggestions: ["React", "Node.js", "PostgreSQL"],
    name_suggestions: ["PromptForge"],
  };

  const mockPRDOutput: PRDOutput = {
    title: "PromptForge PRD",
    overview: "AI documentation platform",
    goals: ["Fast generation", "High quality"],
    user_stories: ["As a dev, I want PRDs"],
    functional_requirements: ["Generate PRDs", "User management", "Project management", "Export", "Version control"],
    non_functional_requirements: ["< 200ms response", "99.9% uptime"],
    out_of_scope: ["Real-time collab"],
    assumptions: ["Modern browsers"],
    success_metrics: ["< 2s load", "80% adoption"],
  };

  const mockUserStoriesOutput: UserStoriesOutput = {
    personas: [
      { name: "Sarah", role: "PM", goals: ["Deliver fast"], pain_points: ["Manual work"], tech_proficiency: "high" },
    ],
    epics: [
      { name: "Authentication", description: "User auth", stories_count: 3 },
    ],
    stories: [],
    sprint_suggestions: [],
  };

  const mockArchitectureOutput: ArchitectureOutput = {
    architecture_pattern: "Modular Monolith",
    decision_rationale: "Faster development with clear boundaries.",
    frontend: { framework: "Next.js", libraries: ["React Query", "Zustand"], state_management: "Zustand", styling: "Tailwind" },
    backend: { runtime: "Node.js 20", framework: "Fastify", libraries: ["Drizzle ORM", "Zod"] },
    database: { primary: "PostgreSQL 16", caching: "Redis 7", search: "Elasticsearch" },
    auth: { strategy: "JWT", implementation: "Passport.js" },
    storage: { files: "AWS S3", cdn: "CloudFront" },
    apis: { internal: ["Auth API", "Project API", "Generation API"], external: ["OpenAI API"] },
    infrastructure: { hosting: "AWS EC2", ci_cd: "GitHub Actions", monitoring: "Prometheus", logging: "Winston" },
    scalability: { bottlenecks: ["AI rate limits"], mitigation_strategies: ["Queue system"], scaling_approach: "Horizontal" },
    security_considerations: ["HTTPS", "SQL injection prevention"],
  };

  const mockBackendOutput: BackendOutput = {
    services: [
      { name: "AuthService", responsibility: "auth", endpoints: [], dependencies: [] },
    ],
    middleware: [],
    error_handling: [],
    validation_strategy: "",
    authentication_flow: "",
    business_logic_notes: [],
  };

  beforeEach(() => {
    agent = new FrontendAgent();
    mockAIProvider = { name: "test-provider", generate: () => Promise.resolve({ content: "", usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 } }) };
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

      mockAIProvider.generate = vi.fn().mockResolvedValueOnce({
        content: JSON.stringify(mockResponse),
        usage: { promptTokens: 2000, completionTokens: 1500, totalTokens: 3500 },
      });

      const result = await agent.execute(mockAIProvider, {
        projectName: "Test",
        projectDescription: "Test",
        analyzerOutput: mockAnalyzerOutput,
        prdOutput: mockPRDOutput,
        userStoriesOutput: mockUserStoriesOutput,
        architectureOutput: mockArchitectureOutput,
        backendOutput: mockBackendOutput,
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
        analyzerOutput: mockAnalyzerOutput,
        prdOutput: mockPRDOutput,
        userStoriesOutput: mockUserStoriesOutput,
        architectureOutput: mockArchitectureOutput,
        backendOutput: mockBackendOutput,
      });
      expect(estimate.input).toBeGreaterThan(100);
      expect(estimate.output).toBe(1500);
    });
  });
});
