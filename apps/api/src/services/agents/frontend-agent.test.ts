import { describe, it, expect, vi, beforeEach } from "vitest";
import { FrontendAgent } from "./frontend-agent";
import type { AIProvider } from "../ai/types";
import type { AnalyzerOutput } from "./analyzer-agent";
import type { PRDOutput } from "./prd-agent";
import type { UserStoriesOutput } from "./user-stories-agent";
import type { ArchitectureOutput } from "./architecture-agent";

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
    goals: ["Fast generation", "High quality", "Easy export"],
    user_stories: ["As a developer, I want PRDs so that I can move faster"],
    functional_requirements: [
      "Generate PRDs",
      "User management",
      "Project management",
      "Export documents",
      "Version control",
    ],
    non_functional_requirements: ["< 200ms response", "99.9% uptime", "Secure by default"],
    out_of_scope: ["Real-time collaboration"],
    assumptions: ["Modern browsers"],
    success_metrics: ["< 2s load", "80% adoption"],
  };

  const mockArchitectureOutput: ArchitectureOutput = {
    architecture_pattern: "Modular Monolith",
    decision_rationale: "Fast to ship while keeping clear boundaries.",
    frontend: {
      framework: "Next.js 14",
      libraries: ["React Query", "Zustand", "React Hook Form", "Zod"],
      state_management: "Zustand",
      styling: "Tailwind CSS",
    },
    backend: {
      runtime: "Node.js 20",
      framework: "Fastify",
      libraries: ["Drizzle ORM", "Zod", "BullMQ", "Passport.js", "Winston"],
    },
    database: {
      primary: "PostgreSQL 16",
      caching: "Redis 7",
      search: "Meilisearch",
    },
    auth: {
      strategy: "JWT + Refresh Tokens",
      implementation: "Passport.js with JWT strategy",
    },
    storage: {
      files: "AWS S3",
      cdn: "CloudFront",
    },
    apis: {
      internal: ["Authentication API", "Project Management API", "Document Generation API"],
      external: ["OpenAI API"],
    },
    infrastructure: {
      hosting: "AWS EC2",
      ci_cd: "GitHub Actions",
      monitoring: "Prometheus + Grafana",
      logging: "Winston + CloudWatch",
    },
    scalability: {
      bottlenecks: ["AI API rate limits"],
      mitigation_strategies: ["Queue requests with retry logic"],
      scaling_approach: "Horizontal scaling",
    },
    security_considerations: ["HTTPS everywhere"],
  };

  const mockUserStoriesOutput: UserStoriesOutput = {
    personas: [
      {
        name: "Sarah",
        role: "Product Manager",
        goals: ["Ship faster"],
        pain_points: ["Manual planning"],
        tech_proficiency: "high",
      },
    ],
    epics: [
      { name: "Authentication", description: "User auth", stories_count: 3 },
      { name: "Projects", description: "Project management", stories_count: 4 },
      { name: "Generation", description: "AI generation", stories_count: 4 },
      { name: "Export", description: "Export docs", stories_count: 2 },
    ],
    stories: [],
    sprint_suggestions: [],
  };

  beforeEach(() => {
    agent = new FrontendAgent();
    mockAIProvider = { name: "test-provider", generate: vi.fn() };
  });

  describe("execute", () => {
    it("should generate valid frontend output", async () => {
      const mockResponse = {
        folder_structure: [
          "src/app",
          "src/components",
          "src/features",
          "src/hooks",
          "src/lib",
        ],
        pages: [
          {
            name: "Landing Page",
            route: "/",
            components: ["Hero", "FeatureGrid", "CTASection"],
            purpose: "Introduces the product and drives signups.",
          },
          {
            name: "Login Page",
            route: "/login",
            components: ["LoginForm", "AuthLayout"],
            purpose: "Authenticates returning users.",
          },
          {
            name: "Dashboard",
            route: "/dashboard",
            components: ["ProjectStats", "RecentProjects", "QuickActions"],
            purpose: "Summarizes the current workspace.",
          },
          {
            name: "Project Detail",
            route: "/projects/:id",
            components: ["ProjectHeader", "GenerationTimeline", "DocumentList"],
            purpose: "Shows the full project state and generated assets.",
          },
          {
            name: "Workspace",
            route: "/workspace/:id",
            components: ["DocumentTabs", "MarkdownViewer", "EditorToolbar"],
            purpose: "Lets users review and edit generated documents.",
          },
          {
            name: "Settings",
            route: "/settings",
            components: ["SettingsForm", "SessionList"],
            purpose: "Manages account preferences and sessions.",
          },
        ],
        components: [
          { name: "Navbar", type: "navigation", props: ["user", "notifications"] },
          { name: "Sidebar", type: "layout", props: ["projects", "activeRoute"] },
          { name: "ProjectCard", type: "data-display", props: ["project", "onOpen"] },
          { name: "DocumentTabs", type: "navigation", props: ["documents", "activeDocument"] },
          { name: "MarkdownViewer", type: "data-display", props: ["content", "toc"] },
          { name: "SearchInput", type: "form", props: ["value", "onChange"] },
          { name: "StatusBadge", type: "feedback", props: ["status"] },
          { name: "PrimaryButton", type: "shared", props: ["children", "onClick", "disabled"] },
        ],
        state_management: [
          "Use Zustand for global project state",
          "Use React Query for server state and caching",
          "Use local component state for form drafts",
          "Use URL state for route-driven filters",
        ],
        routing_strategy: "Use nested routes for authenticated workspace screens and protect private paths with route guards. Keep public routes separate so first-time users can land on the marketing and auth flow without loading the workspace shell.",
        styling_approach: "Use a token-driven design system with Tailwind CSS and shared primitives for spacing, color, and elevation. Keep responsive layouts fluid with mobile-first breakpoints and consistent component variants.",
        performance_optimizations: [
          "Split route-level code with dynamic imports",
          "Cache API responses with React Query",
          "Memoize heavy document viewer subtrees",
          "Virtualize long document lists and tables",
        ],
      };

      vi.mocked(mockAIProvider.generate).mockResolvedValueOnce({
        content: JSON.stringify(mockResponse),
        usage: { promptTokens: 2100, completionTokens: 1900, totalTokens: 4000 },
      });

      const result = await agent.execute(mockAIProvider, {
        projectName: "PromptForge",
        projectDescription: "AI documentation generator",
        analyzerOutput: mockAnalyzerOutput,
        prdOutput: mockPRDOutput,
        userStoriesOutput: mockUserStoriesOutput,
        architectureOutput: mockArchitectureOutput,
      });

      expect(result.folder_structure).toHaveLength(5);
      expect(result.pages).toHaveLength(6);
      expect(result.components).toHaveLength(8);
      expect(result.state_management).toHaveLength(4);
      expect(result.performance_optimizations).toHaveLength(4);
    });

    it("should reject invalid page definitions", async () => {
      const invalidResponse = {
        folder_structure: ["src/app", "src/components", "src/lib", "src/features"],
        pages: [
          {
            name: "Dashboard",
            route: "dashboard",
            components: ["ProjectStats"],
            purpose: "Shows the workspace.",
          },
          {
            name: "Login",
            route: "/login",
            components: ["LoginForm", "AuthLayout"],
            purpose: "Logs in users.",
          },
          {
            name: "Settings",
            route: "/settings",
            components: ["SettingsForm", "SessionList"],
            purpose: "Manages preferences.",
          },
          {
            name: "Project",
            route: "/projects/:id",
            components: ["ProjectHeader", "DocumentList"],
            purpose: "Shows a project.",
          },
          {
            name: "Workspace",
            route: "/workspace/:id",
            components: ["DocumentTabs", "MarkdownViewer"],
            purpose: "Shows generated documents.",
          },
          {
            name: "Admin",
            route: "/admin",
            components: ["AdminTable", "AdminFilters"],
            purpose: "Manages admins.",
          },
        ],
        components: [
          { name: "Navbar", type: "navigation", props: ["user"] },
          { name: "Sidebar", type: "layout", props: ["projects"] },
          { name: "ProjectCard", type: "data-display", props: ["project"] },
          { name: "DocumentTabs", type: "navigation", props: ["documents"] },
          { name: "MarkdownViewer", type: "data-display", props: ["content"] },
          { name: "SearchInput", type: "form", props: ["value"] },
          { name: "StatusBadge", type: "feedback", props: ["status"] },
          { name: "PrimaryButton", type: "shared", props: ["children"] },
        ],
        state_management: ["Zustand", "React Query", "local state", "URL state"],
        routing_strategy: "Use protected nested routes.",
        styling_approach: "Use Tailwind CSS.",
        performance_optimizations: ["Code splitting", "Caching", "Virtualization", "Memoization"],
      };

      vi.mocked(mockAIProvider.generate).mockResolvedValueOnce({
        content: JSON.stringify(invalidResponse),
        usage: { promptTokens: 2100, completionTokens: 1900, totalTokens: 4000 },
      });

      await expect(
        agent.execute(mockAIProvider, {
          projectName: "PromptForge",
          projectDescription: "AI documentation generator",
          analyzerOutput: mockAnalyzerOutput,
          prdOutput: mockPRDOutput,
          userStoriesOutput: mockUserStoriesOutput,
          architectureOutput: mockArchitectureOutput,
        })
      ).rejects.toThrow("route must begin with /");
    });
  });

  describe("getTokenEstimate", () => {
    it("should estimate tokens for frontend generation", () => {
      const estimate = agent.getTokenEstimate({
        projectName: "PromptForge",
        projectDescription: "AI documentation generator",
        analyzerOutput: mockAnalyzerOutput,
        prdOutput: mockPRDOutput,
        userStoriesOutput: mockUserStoriesOutput,
        architectureOutput: mockArchitectureOutput,
      });

      expect(estimate.input).toBeGreaterThan(1000);
      expect(estimate.output).toBe(1800);
    });
  });
});
