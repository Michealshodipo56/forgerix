import { beforeEach, describe, expect, it, vi } from "vitest";

import type { AIProvider } from "../ai/types";

import type { AnalyzerOutput } from "./analyzer-agent";
import type { ArchitectureOutput } from "./architecture-agent";
import { BackendAgent } from "./backend-agent";
import type { DatabaseOutput } from "./database-agent";
import type { PRDOutput } from "./prd-agent";
import type { UserStoriesOutput } from "./user-stories-agent";

describe("BackendAgent", () => {
  let agent: BackendAgent;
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

  const mockDatabaseOutput: DatabaseOutput = {
    database_type: "PostgreSQL 16",
    tables: [],
    relationships: [],
    indexes: [],
    design_notes: [],
  };

  beforeEach(() => {
    agent = new BackendAgent();
    mockAIProvider = { name: "test-provider", generate: () => Promise.resolve({ content: "", usage: { promptTokens: 0, completionTokens: 0, totalTokens: 0 } }) };
  });

  describe("execute", () => {
    it("should generate valid backend architecture", async () => {
      const mockResponse = {
        services: [
          { name: "AuthService", responsibility: "Handle authentication", endpoints: ["POST /login", "POST /register"], dependencies: ["Database", "JWT"] },
          { name: "ProjectService", responsibility: "Manage projects", endpoints: ["GET /projects", "POST /projects"], dependencies: ["Database"] },
          { name: "DocumentService", responsibility: "Manage documents", endpoints: ["GET /documents", "POST /documents"], dependencies: ["Database", "S3"] },
          { name: "GenerationService", responsibility: "AI generation", endpoints: ["POST /generate", "GET /status"], dependencies: ["OpenAI", "Queue"] },
        ],
        middleware: ["Authentication", "Request logging", "Error handling", "Rate limiting"],
        error_handling: ["Global error handler", "Validation errors", "Database errors"],
        validation_strategy: "Use Zod for runtime validation",
        authentication_flow: "JWT-based authentication with refresh tokens",
        business_logic_notes: ["Services are independent", "Use dependency injection", "Implement repository pattern", "Queue long-running tasks"],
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
        architectureOutput: mockArchitectureOutput,
        databaseOutput: mockDatabaseOutput,
        userStoriesOutput: mockUserStoriesOutput,
      });

      expect(result.services).toHaveLength(4);
      expect(result.middleware).toHaveLength(4);
      expect(result.error_handling).toHaveLength(3);
    });
  });

  describe("getTokenEstimate", () => {
    it("should estimate tokens", () => {
      const estimate = agent.getTokenEstimate({
        projectName: "Test",
        projectDescription: "Test",
        analyzerOutput: mockAnalyzerOutput,
        prdOutput: mockPRDOutput,
        architectureOutput: mockArchitectureOutput,
        databaseOutput: mockDatabaseOutput,
        userStoriesOutput: mockUserStoriesOutput,
      });
      expect(estimate.input).toBeGreaterThan(100);
      expect(estimate.output).toBe(1500);
    });
  });
});
