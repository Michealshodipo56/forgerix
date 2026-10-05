import { describe, it, expect, beforeEach } from "vitest";

import type { AIProvider, AIGenerateResponse } from "../ai/types";

import { AnalyzerAgent } from "./analyzer-agent";

// Mock AI Provider
class MockAIProvider implements AIProvider {
  name = "mock";
  private mockResponse: string = "";

  setMockResponse(response: string) {
    this.mockResponse = response;
  }

  async generate(): Promise<AIGenerateResponse> {
    return {
      content: this.mockResponse,
      usage: {
        promptTokens: 100,
        completionTokens: 50,
        totalTokens: 150,
      },
    };
  }
}

describe("AnalyzerAgent", () => {
  let agent: AnalyzerAgent;
  let mockProvider: MockAIProvider;

  beforeEach(() => {
    agent = new AnalyzerAgent();
    mockProvider = new MockAIProvider();
  });

  describe("execute", () => {
    it("should successfully parse valid JSON response", async () => {
      const validResponse = JSON.stringify({
        project_type: "SaaS",
        description: "A project management tool for teams.",
        problem_statement: "Teams struggle with task coordination",
        target_users: ["Project managers", "Team leads"],
        core_features: [
          "Create and assign tasks",
          "Track project progress",
          "Generate reports",
        ],
        similar_products: ["Asana", "Trello", "Monday.com"],
        complexity: "medium",
        tech_suggestions: ["React", "Node.js", "PostgreSQL"],
        name_suggestions: ["TaskFlow", "TeamSync", "ProjectHub"],
      });

      mockProvider.setMockResponse(validResponse);

      const result = await agent.execute(mockProvider, {
        projectName: "Project Manager",
        projectDescription: "A tool for managing projects and teams",
      });

      expect(result.project_type).toBe("SaaS");
      expect(result.complexity).toBe("medium");
      expect(result.target_users).toHaveLength(2);
      expect(result.core_features).toHaveLength(3);
    });

    it("should handle JSON wrapped in markdown code blocks", async () => {
      const responseWithCodeBlock = `\`\`\`json
{
  "project_type": "Mobile App",
  "description": "A fitness tracking application.",
  "problem_statement": "People need to track workouts",
  "target_users": ["Fitness enthusiasts"],
  "core_features": ["Track workouts", "Log meals"],
  "similar_products": ["MyFitnessPal"],
  "complexity": "low",
  "tech_suggestions": ["React Native", "Firebase"],
  "name_suggestions": ["FitTrack", "WorkoutLog"]
}
\`\`\``;

      mockProvider.setMockResponse(responseWithCodeBlock);

      const result = await agent.execute(mockProvider, {
        projectName: "Fitness App",
        projectDescription: "Track your fitness journey",
      });

      expect(result.project_type).toBe("Mobile App");
      expect(result.complexity).toBe("low");
    });

    it("should normalize complexity values", async () => {
      const responseWithUpperCase = JSON.stringify({
        project_type: "API",
        description: "An API service.",
        problem_statement: "Need data access",
        target_users: ["Developers"],
        core_features: ["Create endpoints", "Manage authentication"],
        similar_products: ["Stripe API"],
        complexity: "HIGH",
        tech_suggestions: ["Express"],
        name_suggestions: ["DataAPI"],
      });

      mockProvider.setMockResponse(responseWithUpperCase);

      const result = await agent.execute(mockProvider, {
        projectName: "API Service",
        projectDescription: "A REST API",
      });

      expect(result.complexity).toBe("high");
    });

    it("should default to medium for invalid complexity", async () => {
      const responseWithInvalidComplexity = JSON.stringify({
        project_type: "Tool",
        description: "A development tool.",
        problem_statement: "Developers need automation",
        target_users: ["Developers"],
        core_features: ["Automate tasks"],
        similar_products: ["Gulp"],
        complexity: "very-complex",
        tech_suggestions: ["Node.js"],
        name_suggestions: ["DevTool"],
      });

      mockProvider.setMockResponse(responseWithInvalidComplexity);

      const result = await agent.execute(mockProvider, {
        projectName: "Dev Tool",
        projectDescription: "Automation tool",
      });

      expect(result.complexity).toBe("medium");
    });

    it("should throw error for invalid JSON", async () => {
      mockProvider.setMockResponse("This is not JSON");

      await expect(
        agent.execute(mockProvider, {
          projectName: "Test",
          projectDescription: "Test project",
        }),
      ).rejects.toThrow("Failed to parse analyzer output");
    });
  });

  describe("validation", () => {
    it("should repair an empty target_users array", async () => {
      const invalidResponse = JSON.stringify({
        project_type: "SaaS",
        description: "A tool.",
        problem_statement: "Problem",
        target_users: [],
        core_features: ["Feature one"],
        similar_products: ["Product"],
        complexity: "low",
        tech_suggestions: ["Tech"],
        name_suggestions: ["Name"],
      });

      mockProvider.setMockResponse(invalidResponse);

      const result = await agent.execute(mockProvider, {
        projectName: "Test",
        projectDescription: "Test",
      });
      expect(result.target_users).toEqual(["Primary end users", "Operators"]);
    });

    it("should repair an empty core_features array", async () => {
      const invalidResponse = JSON.stringify({
        project_type: "SaaS",
        description: "A tool.",
        problem_statement: "Problem",
        target_users: ["User"],
        core_features: [],
        similar_products: ["Product"],
        complexity: "low",
        tech_suggestions: ["Tech"],
        name_suggestions: ["Name"],
      });

      mockProvider.setMockResponse(invalidResponse);

      const result = await agent.execute(mockProvider, {
        projectName: "Test",
        projectDescription: "Test",
      });
      expect(result.core_features).toHaveLength(3);
    });

    it("should limit core_features to 8 items", async () => {
      const invalidResponse = JSON.stringify({
        project_type: "SaaS",
        description: "A tool.",
        problem_statement: "Problem",
        target_users: ["User"],
        core_features: [
          "Feature 1",
          "Feature 2",
          "Feature 3",
          "Feature 4",
          "Feature 5",
          "Feature 6",
          "Feature 7",
          "Feature 8",
          "Feature 9",
        ],
        similar_products: ["Product"],
        complexity: "low",
        tech_suggestions: ["Tech"],
        name_suggestions: ["Name"],
      });

      mockProvider.setMockResponse(invalidResponse);

      const result = await agent.execute(mockProvider, {
        projectName: "Test",
        projectDescription: "Test",
      });
      expect(result.core_features).toHaveLength(8);
    });

    it("should preserve provider name suggestions with punctuation", async () => {
      const invalidResponse = JSON.stringify({
        project_type: "SaaS",
        description: "A tool.",
        problem_statement: "Problem",
        target_users: ["User"],
        core_features: ["Create items"],
        similar_products: ["Product"],
        complexity: "low",
        tech_suggestions: ["Tech"],
        name_suggestions: ["App-Name", "Tool.io"],
      });

      mockProvider.setMockResponse(invalidResponse);

      const result = await agent.execute(mockProvider, {
        projectName: "Test",
        projectDescription: "Test",
      });
      expect(result.name_suggestions).toEqual(["App-Name", "Tool.io"]);
    });

    it("should preserve longer provider name suggestions", async () => {
      const invalidResponse = JSON.stringify({
        project_type: "SaaS",
        description: "A tool.",
        problem_statement: "Problem",
        target_users: ["User"],
        core_features: ["Create items"],
        similar_products: ["Product"],
        complexity: "low",
        tech_suggestions: ["Tech"],
        name_suggestions: ["My Super Amazing App Tool"],
      });

      mockProvider.setMockResponse(invalidResponse);

      const result = await agent.execute(mockProvider, {
        projectName: "Test",
        projectDescription: "Test",
      });
      expect(result.name_suggestions).toEqual(["My Super Amazing App Tool"]);
    });
  });

  describe("getTokenEstimate", () => {
    it("should provide token estimates", () => {
      const estimate = agent.getTokenEstimate({
        projectName: "Test Project",
        projectDescription: "This is a test project description",
      });

      expect(estimate).toHaveProperty("input");
      expect(estimate).toHaveProperty("output");
      expect(estimate.input).toBeGreaterThan(0);
      expect(estimate.output).toBeGreaterThan(0);
    });

    it("should scale estimates with input size", () => {
      const shortEstimate = agent.getTokenEstimate({
        projectName: "App",
        projectDescription: "Simple app",
      });

      const longEstimate = agent.getTokenEstimate({
        projectName: "Complex Enterprise Application",
        projectDescription:
          "This is a very long and detailed description of a complex enterprise application that includes many features and requirements",
      });

      expect(longEstimate.input).toBeGreaterThan(shortEstimate.input);
    });
  });
});
