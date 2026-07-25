import { describe, it, expect, vi, beforeEach } from "vitest";

import type { AIProvider } from "../ai/types";

import { ApiAgent } from "./api-agent";

describe("ApiAgent", () => {
  let agent: ApiAgent;
  let mockAIProvider: AIProvider;

  beforeEach(() => {
    agent = new ApiAgent();
    mockAIProvider = { name: "test-provider", generate: vi.fn() };
  });

  describe("execute", () => {
    it("should generate valid API specification", async () => {
      const mockResponse = {
        base_url: "https://api.example.com",
        version: "v1",
        endpoints: Array(15).fill(null).map((_, i) => ({
          method: i % 4 === 0 ? "GET" : i % 4 === 1 ? "POST" : i % 4 === 2 ? "PUT" : "DELETE",
          path: `/resource${i}`,
          description: `Endpoint ${i}`,
          request_body: i % 2 === 0 ? "JSON payload" : undefined,
          response: "JSON response",
          auth_required: true,
          rate_limit: "100/min",
        })),
        authentication: {
          type: "Bearer Token",
          header: "Authorization",
          token_format: "Bearer <token>",
        },
        error_responses: [
          { code: 400, message: "Bad Request", description: "Invalid input" },
          { code: 401, message: "Unauthorized", description: "Auth failed" },
          { code: 403, message: "Forbidden", description: "No permission" },
          { code: 404, message: "Not Found", description: "Resource not found" },
          { code: 500, message: "Internal Error", description: "Server error" },
        ],
        rate_limiting: "100 requests per minute per user",
        pagination_strategy: "Cursor-based pagination",
      };

      vi.mocked(mockAIProvider.generate).mockResolvedValueOnce({
        content: JSON.stringify(mockResponse),
        usage: { promptTokens: 2000, completionTokens: 2000, totalTokens: 4000 },
      });

      const result = await agent.execute(mockAIProvider, {
        projectName: "Test",
        projectDescription: "Test",
        analyzerOutput: {},
        databaseOutput: { tables: [{ name: "users" }] },
        backendOutput: { services: [{ name: "AuthService" }] },
      });

      expect(result.endpoints).toHaveLength(15);
      expect(result.error_responses).toHaveLength(5);
    });
  });

  describe("getTokenEstimate", () => {
    it("should estimate tokens", () => {
      const estimate = agent.getTokenEstimate({
        projectName: "Test",
        projectDescription: "Test",
        analyzerOutput: {},
        databaseOutput: {},
        backendOutput: {},
      });
      expect(estimate.input).toBe(2000);
      expect(estimate.output).toBe(2000);
    });
  });
});
