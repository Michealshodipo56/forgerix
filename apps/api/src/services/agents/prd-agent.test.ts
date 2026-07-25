import { describe, it, expect, beforeEach } from "vitest";

import type { AIProvider, AIGenerateResponse } from "../ai/types";

import type { AnalyzerOutput } from "./analyzer-agent";
import type { BusinessAnalysisOutput } from "./business-analysis-agent";
import { PRDAgent } from "./prd-agent";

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
        promptTokens: 300,
        completionTokens: 150,
        totalTokens: 450,
      },
    };
  }
}

// Mock data
const mockAnalyzerOutput: AnalyzerOutput = {
  project_type: "SaaS",
  description: "Project management tool",
  problem_statement: "Teams struggle with coordination",
  target_users: ["Project managers", "Team leads"],
  core_features: ["Create tasks", "Track progress"],
  similar_products: ["Asana", "Trello"],
  complexity: "medium",
  tech_suggestions: ["React", "Node.js"],
  name_suggestions: ["TaskFlow", "TeamSync"],
};

const mockBusinessAnalysisOutput: BusinessAnalysisOutput = {
  vision: "Leading project management platform. Transform team collaboration.",
  mission: "Provide intuitive tools. Help teams succeed.",
  business_goals: ["Acquire 10k users", "Achieve 40% MAU", "Generate $50k MRR", "95% uptime"],
  problem_statement: "Teams face coordination challenges",
  market_overview: {
    target_market: "SMB tech teams",
    market_size: "TAM: $10B",
    competitors: ["Asana", "Trello"],
    competitive_advantage: "AI-powered prioritization",
  },
  value_proposition: "Get more done with AI",
  success_criteria: ["CAC < $20", "Churn < 5%", "NPS > 50", "Load < 2s", "95% adoption"],
  assumptions: ["Users pay for tools", "AI provides value", "Market has room", "Stack scales"],
  risks: [
    { risk: "High CAC", severity: "medium", mitigation: "Viral growth" },
    { risk: "Competition", severity: "high", mitigation: "AI differentiation" },
    { risk: "Scaling", severity: "medium", mitigation: "Cloud architecture" },
    { risk: "Privacy", severity: "high", mitigation: "SOC 2" },
  ],
};

describe("PRDAgent", () => {
  let agent: PRDAgent;
  let mockProvider: MockAIProvider;

  beforeEach(() => {
    agent = new PRDAgent();
    mockProvider = new MockAIProvider();
  });

  describe("execute", () => {
    it("should successfully parse valid PRD response", async () => {
      const validResponse = JSON.stringify({
        title: "TaskFlow - Product Requirements Document",
        overview: "A modern project management platform. Built for remote teams. Powered by AI.",
        goals: [
          "Enable project creation in under 2 minutes",
          "Achieve 80% daily active user rate",
          "Support teams of 5-50 members efficiently",
        ],
        user_stories: [
          "As a project manager, I want to create tasks with priorities so that my team knows what to focus on",
          "As a team member, I want to see my assigned tasks so that I know what to work on",
          "As a team lead, I want to track progress so that I can report to stakeholders",
          "As a user, I want to receive notifications so that I stay updated",
        ],
        functional_requirements: [
          "System must allow users to create, edit, and delete projects",
          "System must support task assignment and status tracking",
          "System must send email notifications for task updates",
          "System must provide dashboard with project overview",
          "System must allow file attachments on tasks",
        ],
        non_functional_requirements: [
          "API response time < 200ms for 95% of requests",
          "Support 10,000 concurrent users",
          "99.9% uptime SLA",
          "Mobile responsive design",
        ],
        out_of_scope: [
          "Real-time collaboration features",
          "Native mobile applications",
          "Advanced analytics dashboard",
        ],
        assumptions: [
          "Users have modern browsers (Chrome 90+)",
          "Team has cloud infrastructure access",
          "Users understand project management basics",
        ],
        success_metrics: [
          "Page load time < 2 seconds",
          "80% feature adoption within 30 days",
          "NPS score > 50",
          "Customer acquisition cost < $25",
        ],
      });

      mockProvider.setMockResponse(validResponse);

      const result = await agent.execute(mockProvider, {
        projectName: "TaskFlow",
        projectDescription: "Project management tool",
        analyzerOutput: mockAnalyzerOutput,
        businessAnalysisOutput: mockBusinessAnalysisOutput,
      });

      expect(result.title).toContain("TaskFlow");
      expect(result.goals).toHaveLength(3);
      expect(result.user_stories).toHaveLength(4);
      expect(result.functional_requirements).toHaveLength(5);
    });

    it("should validate user story format", async () => {
      const invalidResponse = JSON.stringify({
        title: "Test PRD",
        overview: "A test. Two sentences. Three sentences.",
        goals: ["Goal 1", "Goal 2", "Goal 3"],
        user_stories: [
          "As a user, I want to do something so that I get benefit", // valid
          "I want to do this", // invalid - missing format
          "As a user, I need this", // invalid - missing "so that"
          "As a user, I want to test so that it works", // valid
        ],
        functional_requirements: [
          "System must do A",
          "System must do B",
          "System must do C",
          "System must do D",
          "System must do E",
        ],
        non_functional_requirements: ["Req 1", "Req 2", "Req 3", "Req 4"],
        out_of_scope: ["Item 1", "Item 2", "Item 3"],
        assumptions: ["Assumption 1", "Assumption 2", "Assumption 3"],
        success_metrics: ["Metric < 100ms", "Score > 50", "Rate > 80%", "Cost < $20"],
      });

      mockProvider.setMockResponse(invalidResponse);

      await expect(
        agent.execute(mockProvider, {
          projectName: "Test",
          projectDescription: "Test",
          analyzerOutput: mockAnalyzerOutput,
          businessAnalysisOutput: mockBusinessAnalysisOutput,
        })
      ).rejects.toThrow("must follow format");
    });

    it("should reject success metrics without numbers", async () => {
      const invalidResponse = JSON.stringify({
        title: "Test PRD",
        overview: "A test. With overview.",
        goals: ["Goal 1", "Goal 2", "Goal 3"],
        user_stories: [
          "As a user, I want to test so that it works",
          "As a admin, I want to manage so that I control",
          "As a developer, I want to build so that users benefit",
          "As a manager, I want to track so that I know progress",
        ],
        functional_requirements: [
          "Must do A",
          "Must do B",
          "Must do C",
          "Must do D",
          "Must do E",
        ],
        non_functional_requirements: ["Req 1", "Req 2", "Req 3", "Req 4"],
        out_of_scope: ["Item 1", "Item 2", "Item 3"],
        assumptions: ["Assumption 1", "Assumption 2", "Assumption 3"],
        success_metrics: [
          "Fast performance", // vague
          "Easy to use", // vague
          "Load time < 2s", // valid
          "Good user experience", // vague
        ],
      });

      mockProvider.setMockResponse(invalidResponse);

      await expect(
        agent.execute(mockProvider, {
          projectName: "Test",
          projectDescription: "Test",
          analyzerOutput: mockAnalyzerOutput,
          businessAnalysisOutput: mockBusinessAnalysisOutput,
        })
      ).rejects.toThrow("must be quantified");
    });
  });

  describe("validation", () => {
    it("should enforce out_of_scope requirement", async () => {
      const invalidResponse = JSON.stringify({
        title: "Test PRD",
        overview: "Test overview. Two sentences.",
        goals: ["Goal 1", "Goal 2", "Goal 3"],
        user_stories: [
          "As a user, I want A so that B",
          "As a user, I want C so that D",
          "As a user, I want E so that F",
          "As a user, I want G so that H",
        ],
        functional_requirements: ["R1", "R2", "R3", "R4", "R5"],
        non_functional_requirements: ["NR1", "NR2", "NR3", "NR4"],
        out_of_scope: ["Only one item"], // Too few
        assumptions: ["A1", "A2", "A3"],
        success_metrics: ["M1 > 50", "M2 < 100", "M3 = 80%", "M4 < $20"],
      });

      mockProvider.setMockResponse(invalidResponse);

      await expect(
        agent.execute(mockProvider, {
          projectName: "Test",
          projectDescription: "Test",
          analyzerOutput: mockAnalyzerOutput,
          businessAnalysisOutput: mockBusinessAnalysisOutput,
        })
      ).rejects.toThrow("out_of_scope must have 3-5 items");
    });
  });

  describe("getTokenEstimate", () => {
    it("should provide token estimates", () => {
      const estimate = agent.getTokenEstimate({
        projectName: "Test Project",
        projectDescription: "Test description",
        analyzerOutput: mockAnalyzerOutput,
        businessAnalysisOutput: mockBusinessAnalysisOutput,
      });

      expect(estimate).toHaveProperty("input");
      expect(estimate).toHaveProperty("output");
      expect(estimate.input).toBeGreaterThan(0);
      expect(estimate.output).toBe(1000);
    });
  });
});
