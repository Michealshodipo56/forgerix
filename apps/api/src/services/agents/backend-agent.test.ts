import { describe, it, expect, vi, beforeEach } from "vitest";
import { BackendAgent } from "./backend-agent";
import type { AIProvider } from "../ai/types";
import type { AnalyzerOutput } from "./analyzer-agent";
import type { PRDOutput } from "./prd-agent";
import type { ArchitectureOutput } from "./architecture-agent";
import type { DatabaseOutput } from "./database-agent";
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

  const mockDatabaseOutput: DatabaseOutput = {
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
          { name: "document_type", type: "VARCHAR(50)", constraints: "NOT NULL" },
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
          { name: "started_at", type: "TIMESTAMPTZ", constraints: "" },
          { name: "completed_at", type: "TIMESTAMPTZ", constraints: "" },
          { name: "created_at", type: "TIMESTAMPTZ", constraints: "NOT NULL DEFAULT NOW()" },
          { name: "updated_at", type: "TIMESTAMPTZ", constraints: "NOT NULL DEFAULT NOW()" },
        ],
      },
    ],
    relationships: [
      "projects.user_id → users.id (N:1)",
      "documents.project_id → projects.id (N:1)",
      "generations.project_id → projects.id (N:1)",
      "documents.version → documents.version (1:1)",
      "documents.project_id → projects.id (N:1)",
    ],
    indexes: [
      "CREATE INDEX idx_projects_user_id ON projects(user_id)",
      "CREATE INDEX idx_documents_project_id ON documents(project_id)",
      "CREATE INDEX idx_documents_type ON documents(document_type)",
      "CREATE INDEX idx_generations_project_id ON generations(project_id)",
      "CREATE UNIQUE INDEX idx_users_email ON users(email)",
    ],
    design_notes: [
      "All tables use UUID primary keys for distributed compatibility",
      "Timestamps use TIMESTAMPTZ for timezone-aware auditing",
      "Foreign keys enforce referential integrity",
      "Indexes are placed on foreign keys and frequent lookup columns",
    ],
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
    agent = new BackendAgent();
    mockAIProvider = { name: "test-provider", generate: vi.fn() };
  });

  describe("execute", () => {
    it("should generate valid backend output", async () => {
      const mockResponse = {
        services: [
          {
            name: "auth_service",
            responsibility: "Handles login, token issuance, and session refresh.",
            endpoints: ["POST /auth/login", "POST /auth/refresh"],
            dependencies: ["users_repository"],
          },
          {
            name: "project_service",
            responsibility: "Manages project lifecycle and ownership.",
            endpoints: ["GET /projects", "POST /projects", "PATCH /projects/:id"],
            dependencies: ["projects_repository"],
          },
          {
            name: "document_service",
            responsibility: "Stores generated documents and version history.",
            endpoints: ["GET /documents", "POST /documents", "GET /documents/:id"],
            dependencies: ["projects_repository", "documents_repository"],
          },
          {
            name: "generation_service",
            responsibility: "Coordinates AI generation jobs and persistence.",
            endpoints: ["POST /generations", "GET /generations/:id"],
            dependencies: ["queue_worker", "documents_repository"],
          },
        ],
        api_layers: [
          "Route handlers",
          "Application services",
          "Domain services",
          "Repository layer",
        ],
        middleware: [
          "Authentication middleware",
          "Request logging middleware",
          "Validation middleware",
          "Rate limiting middleware",
        ],
        background_jobs: [
          "document_generation_job - executes AI document generation workflows",
          "notification_dispatch_job - sends async notifications",
          "cleanup_job - removes stale temporary artifacts",
        ],
        error_handling: [
          "Validate request payloads before entering domain logic",
          "Return typed application errors with stable error codes",
          "Retry transient queue and external API failures with backoff",
        ],
        validation_strategy: "Use schema validation at the API boundary with shared Zod schemas. Revalidate critical domain objects inside application services before persistence.",
        authentication_flow: "Issue short-lived access tokens and rotating refresh tokens after login. Guard protected routes with middleware and check ownership before mutating project data.",
        business_logic_notes: [
          "Keep project ownership checks inside application services, not controllers",
          "Persist generation jobs before calling the AI provider",
          "Use transactions when writing documents and version records together",
          "Record soft failures so retryable jobs can resume safely",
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
        architectureOutput: mockArchitectureOutput,
        databaseOutput: mockDatabaseOutput,
        userStoriesOutput: mockUserStoriesOutput,
      });

      expect(result.services).toHaveLength(4);
      expect(result.api_layers).toHaveLength(4);
      expect(result.middleware).toHaveLength(4);
      expect(result.background_jobs).toHaveLength(3);
      expect(result.business_logic_notes).toHaveLength(4);
    });

    it("should reject invalid service definitions", async () => {
      const invalidResponse = {
        services: [
          {
            name: "auth service",
            responsibility: "Handles auth.",
            endpoints: ["POST /auth/login"],
            dependencies: [],
          },
          {
            name: "project_service",
            responsibility: "Manages projects.",
            endpoints: ["GET /projects", "POST /projects"],
            dependencies: [],
          },
          {
            name: "document_service",
            responsibility: "Stores documents.",
            endpoints: ["GET /documents", "POST /documents"],
            dependencies: [],
          },
          {
            name: "generation_service",
            responsibility: "Runs generation.",
            endpoints: ["POST /generations", "GET /generations/:id"],
            dependencies: [],
          },
        ],
        api_layers: ["Route handlers", "Services", "Repositories"],
        middleware: ["Authentication middleware", "Validation middleware", "Logging middleware", "Rate limiting middleware"],
        background_jobs: ["document_generation_job", "notification_dispatch_job", "cleanup_job"],
        error_handling: ["Validate input", "Retry transient failures", "Return typed errors"],
        validation_strategy: "Use Zod schemas at the edge. Revalidate domain objects in services.",
        authentication_flow: "Use JWT access tokens and refresh tokens.",
        business_logic_notes: ["Note 1", "Note 2", "Note 3", "Note 4"],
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
          architectureOutput: mockArchitectureOutput,
          databaseOutput: mockDatabaseOutput,
          userStoriesOutput: mockUserStoriesOutput,
        })
      ).rejects.toThrow("snake_case");
    });
  });

  describe("getTokenEstimate", () => {
    it("should estimate tokens for backend generation", () => {
      const estimate = agent.getTokenEstimate({
        projectName: "PromptForge",
        projectDescription: "AI documentation generator",
        analyzerOutput: mockAnalyzerOutput,
        prdOutput: mockPRDOutput,
        architectureOutput: mockArchitectureOutput,
        databaseOutput: mockDatabaseOutput,
        userStoriesOutput: mockUserStoriesOutput,
      });

      expect(estimate.input).toBeGreaterThan(1000);
      expect(estimate.output).toBe(1800);
    });
  });
});
