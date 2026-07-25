import { describe, it, expect, vi, beforeEach } from "vitest";

import type { AIProvider } from "../ai/types";

import type { AnalyzerOutput } from "./analyzer-agent";
import type { ArchitectureOutput } from "./architecture-agent";
import { DatabaseAgent } from "./database-agent";
import type { PRDOutput } from "./prd-agent";
import type { UserStoriesOutput } from "./user-stories-agent";

describe("DatabaseAgent", () => {
  let agent: DatabaseAgent;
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
      { name: "Mike", role: "Dev", goals: ["Quality code"], pain_points: ["Unclear reqs"], tech_proficiency: "high" },
      { name: "Lisa", role: "Writer", goals: ["Clear docs"], pain_points: ["Formatting"], tech_proficiency: "medium" },
    ],
    epics: [
      { name: "Authentication", description: "User auth", stories_count: 3 },
      { name: "Projects", description: "Project mgmt", stories_count: 5 },
      { name: "Generation", description: "AI generation", stories_count: 6 },
      { name: "Export", description: "Export docs", stories_count: 2 },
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

  beforeEach(() => {
    agent = new DatabaseAgent();
    mockAIProvider = { name: "test-provider", generate: vi.fn() };
  });

  describe("execute", () => {
    it("should generate valid database schema", async () => {
      const mockResponse = {
        database_type: "PostgreSQL 16",
        tables: [
          {
            name: "users",
            description: "Stores user account information",
            fields: [
              { name: "id", type: "UUID", constraints: "PRIMARY KEY DEFAULT gen_random_uuid()" },
              { name: "email", type: "VARCHAR(255)", constraints: "UNIQUE NOT NULL" },
              { name: "password_hash", type: "VARCHAR(255)", constraints: "NOT NULL" },
              { name: "name", type: "VARCHAR(128)", constraints: "NOT NULL" },
              { name: "created_at", type: "TIMESTAMPTZ", constraints: "NOT NULL DEFAULT NOW()" },
              { name: "updated_at", type: "TIMESTAMPTZ", constraints: "NOT NULL DEFAULT NOW()" },
            ],
          },
          {
            name: "projects",
            description: "Stores project information",
            fields: [
              { name: "id", type: "UUID", constraints: "PRIMARY KEY DEFAULT gen_random_uuid()" },
              { name: "user_id", type: "UUID", constraints: "NOT NULL REFERENCES users(id)" },
              { name: "title", type: "VARCHAR(255)", constraints: "NOT NULL" },
              { name: "description", type: "TEXT", constraints: "NOT NULL" },
              { name: "status", type: "VARCHAR(50)", constraints: "NOT NULL DEFAULT 'draft'" },
              { name: "created_at", type: "TIMESTAMPTZ", constraints: "NOT NULL DEFAULT NOW()" },
              { name: "updated_at", type: "TIMESTAMPTZ", constraints: "NOT NULL DEFAULT NOW()" },
            ],
          },
          {
            name: "documents",
            description: "Stores generated documents",
            fields: [
              { name: "id", type: "UUID", constraints: "PRIMARY KEY DEFAULT gen_random_uuid()" },
              { name: "project_id", type: "UUID", constraints: "NOT NULL REFERENCES projects(id)" },
              { name: "type", type: "VARCHAR(50)", constraints: "NOT NULL" },
              { name: "title", type: "VARCHAR(255)", constraints: "NOT NULL" },
              { name: "content", type: "TEXT", constraints: "NOT NULL" },
              { name: "version", type: "INTEGER", constraints: "NOT NULL DEFAULT 1" },
              { name: "created_at", type: "TIMESTAMPTZ", constraints: "NOT NULL DEFAULT NOW()" },
              { name: "updated_at", type: "TIMESTAMPTZ", constraints: "NOT NULL DEFAULT NOW()" },
            ],
          },
          {
            name: "generations",
            description: "Tracks AI generation jobs",
            fields: [
              { name: "id", type: "UUID", constraints: "PRIMARY KEY DEFAULT gen_random_uuid()" },
              { name: "project_id", type: "UUID", constraints: "NOT NULL REFERENCES projects(id)" },
              { name: "status", type: "VARCHAR(50)", constraints: "NOT NULL" },
              { name: "total_tokens", type: "INTEGER", constraints: "NOT NULL DEFAULT 0" },
              { name: "created_at", type: "TIMESTAMPTZ", constraints: "NOT NULL DEFAULT NOW()" },
              { name: "updated_at", type: "TIMESTAMPTZ", constraints: "NOT NULL DEFAULT NOW()" },
            ],
          },
          {
            name: "api_keys",
            description: "Stores user API keys",
            fields: [
              { name: "id", type: "UUID", constraints: "PRIMARY KEY DEFAULT gen_random_uuid()" },
              { name: "user_id", type: "UUID", constraints: "NOT NULL REFERENCES users(id)" },
              { name: "key_hash", type: "VARCHAR(255)", constraints: "NOT NULL" },
              { name: "name", type: "VARCHAR(100)", constraints: "NOT NULL" },
              { name: "created_at", type: "TIMESTAMPTZ", constraints: "NOT NULL DEFAULT NOW()" },
              { name: "updated_at", type: "TIMESTAMPTZ", constraints: "NOT NULL DEFAULT NOW()" },
            ],
          },
          {
            name: "subscriptions",
            description: "Manages user subscriptions",
            fields: [
              { name: "id", type: "UUID", constraints: "PRIMARY KEY DEFAULT gen_random_uuid()" },
              { name: "user_id", type: "UUID", constraints: "NOT NULL REFERENCES users(id)" },
              { name: "tier", type: "VARCHAR(50)", constraints: "NOT NULL" },
              { name: "status", type: "VARCHAR(50)", constraints: "NOT NULL" },
              { name: "created_at", type: "TIMESTAMPTZ", constraints: "NOT NULL DEFAULT NOW()" },
              { name: "updated_at", type: "TIMESTAMPTZ", constraints: "NOT NULL DEFAULT NOW()" },
            ],
          },
        ],
        relationships: [
          "projects.user_id → users.id (N:1)",
          "documents.project_id → projects.id (N:1)",
          "generations.project_id → projects.id (N:1)",
          "api_keys.user_id → users.id (N:1)",
          "subscriptions.user_id → users.id (1:1)",
        ],
        indexes: [
          "CREATE INDEX idx_projects_user_id ON projects(user_id)",
          "CREATE INDEX idx_documents_project_id ON documents(project_id)",
          "CREATE INDEX idx_documents_type ON documents(type)",
          "CREATE INDEX idx_generations_project_id ON generations(project_id)",
          "CREATE UNIQUE INDEX idx_users_email ON users(email)",
        ],
        design_notes: [
          "All tables use UUID primary keys for distributed system compatibility",
          "Timestamps use TIMESTAMPTZ for timezone awareness",
          "Foreign keys enforce referential integrity",
          "Indexes added on all foreign keys for query performance",
        ],
      };

      vi.mocked(mockAIProvider.generate).mockResolvedValueOnce({
        content: JSON.stringify(mockResponse),
        usage: { promptTokens: 2000, completionTokens: 2000, totalTokens: 4000 },
      });

      const result = await agent.execute(mockAIProvider, {
        projectName: "PromptForge",
        projectDescription: "AI documentation generator",
        analyzerOutput: mockAnalyzerOutput,
        prdOutput: mockPRDOutput,
        userStoriesOutput: mockUserStoriesOutput,
        architectureOutput: mockArchitectureOutput,
      });

      expect(result.database_type).toBe("PostgreSQL 16");
      expect(result.tables).toHaveLength(6);
      expect(result.relationships).toHaveLength(5);
      expect(result.indexes).toHaveLength(5);
      expect(result.design_notes).toHaveLength(4);
    });

    it("should validate tables must have id, created_at, updated_at", async () => {
      const invalidResponse = {
        database_type: "PostgreSQL",
        tables: [
          {
            name: "users",
            description: "User table",
            fields: [{ name: "email", type: "VARCHAR(255)", constraints: "UNIQUE" }],
          },
          ...Array(5).fill({ name: "table", description: "desc", fields: [
            { name: "id", type: "UUID", constraints: "PRIMARY KEY" },
            { name: "created_at", type: "TIMESTAMPTZ", constraints: "NOT NULL" },
            { name: "updated_at", type: "TIMESTAMPTZ", constraints: "NOT NULL" },
          ]}),
        ],
        relationships: ["a.b → c.d (1:N)", "e.f → g.h (1:N)", "i.j → k.l (1:N)", "m.n → o.p (1:N)", "q.r → s.t (1:N)"],
        indexes: ["CREATE INDEX idx1 ON t1(c1)", "CREATE INDEX idx2 ON t2(c2)", "CREATE INDEX idx3 ON t3(c3)", "CREATE INDEX idx4 ON t4(c4)", "CREATE INDEX idx5 ON t5(c5)"],
        design_notes: ["Note 1", "Note 2", "Note 3", "Note 4"],
      };

      vi.mocked(mockAIProvider.generate).mockResolvedValueOnce({
        content: JSON.stringify(invalidResponse),
        usage: { promptTokens: 2000, completionTokens: 2000, totalTokens: 4000 },
      });

      await expect(
        agent.execute(mockAIProvider, {
          projectName: "Test",
          projectDescription: "Test",
          analyzerOutput: mockAnalyzerOutput,
          prdOutput: mockPRDOutput,
          userStoriesOutput: mockUserStoriesOutput,
          architectureOutput: mockArchitectureOutput,
        })
      ).rejects.toThrow("must have");
    });
  });

  describe("getTokenEstimate", () => {
    it("should estimate tokens for database generation", () => {
      const estimate = agent.getTokenEstimate({
        projectName: "PromptForge",
        projectDescription: "AI documentation generator",
        analyzerOutput: mockAnalyzerOutput,
        prdOutput: mockPRDOutput,
        userStoriesOutput: mockUserStoriesOutput,
        architectureOutput: mockArchitectureOutput,
      });

      expect(estimate.input).toBeGreaterThan(1000);
      expect(estimate.output).toBe(2000);
    });
  });
});
