import { describe, it, expect, vi, beforeEach } from "vitest";
import { BackendAgent } from "./backend-agent";
import type { AIProvider } from "../ai/types";

describe("BackendAgent", () => {
  let agent: BackendAgent;
  let mockAIProvider: AIProvider;

  beforeEach(() => {
    agent = new BackendAgent();
    mockAIProvider = { name: "test-provider", generate: vi.fn() };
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

      vi.mocked(mockAIProvider.generate).mockResolvedValueOnce({
        content: JSON.stringify(mockResponse),
        usage: { promptTokens: 2000, completionTokens: 1500, totalTokens: 3500 },
      });

      const result = await agent.execute(mockAIProvider, {
        projectName: "Test",
        projectDescription: "Test",
        analyzerOutput: { target_users: ["Devs"], core_features: ["Gen docs"] },
        prdOutput: {},
        architectureOutput: { backend: { framework: "Fastify" } },
        databaseOutput: { database_type: "PostgreSQL" },
        userStoriesOutput: { stories: [] },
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
        analyzerOutput: {},
        prdOutput: {},
        architectureOutput: {},
        databaseOutput: {},
        userStoriesOutput: {},
      });
      expect(estimate.input).toBeGreaterThan(100);
      expect(estimate.output).toBe(1500);
    });
  });
});
