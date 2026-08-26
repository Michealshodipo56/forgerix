import { describe, it, expect, beforeEach } from "vitest";

import type { AIProvider, AIGenerateResponse } from "../ai/types";

import type { AnalyzerOutput } from "./analyzer-agent";
import { BusinessAnalysisAgent } from "./business-analysis-agent";

// Mock AI Provider
class MockAIProvider implements AIProvider {
  name = "mock";
  private mockResponse: string = "";

  setMockResponse(response: string) {
    this.mockResponse = response;
  }

  generate(): Promise<AIGenerateResponse> {
    return Promise.resolve({
      content: this.mockResponse,
      usage: {
        promptTokens: 200,
        completionTokens: 100,
        totalTokens: 300,
      },
    });
  }
}

// Mock Analyzer Output
const mockAnalyzerOutput: AnalyzerOutput = {
  project_type: "SaaS",
  description: "A project management tool for teams.",
  problem_statement: "Teams struggle with coordination",
  target_users: ["Project managers", "Team leads"],
  core_features: ["Create tasks", "Track progress"],
  similar_products: ["Asana", "Trello"],
  complexity: "medium",
  tech_suggestions: ["React", "Node.js"],
  name_suggestions: ["TaskFlow", "TeamSync"],
};

describe("BusinessAnalysisAgent", () => {
  let agent: BusinessAnalysisAgent;
  let mockProvider: MockAIProvider;

  beforeEach(() => {
    agent = new BusinessAnalysisAgent();
    mockProvider = new MockAIProvider();
  });

  describe("execute", () => {
    it("should successfully parse valid JSON response", async () => {
      const validResponse = JSON.stringify({
        vision: "To become the leading project management platform. Empowering teams worldwide.",
        mission: "We provide intuitive tools for project coordination. Helping teams achieve their goals.",
        business_goals: [
          "Acquire 10,000 users in 6 months",
          "Achieve 40% MAU rate",
          "Generate $50k MRR by month 12",
          "Maintain 95% uptime",
        ],
        problem_statement:
          "Modern teams face challenges in coordinating work across distributed locations. Current tools are either too complex or lack essential features. This leads to miscommunication and delays.",
        market_overview: {
          target_market:
            "Small to medium-sized tech teams with 5-50 members. Remote-first companies looking for collaboration tools.",
          market_size: "TAM: $10B, SAM: $2B, SOM: $50M in first 3 years",
          competitors: ["Asana", "Trello", "Monday.com", "ClickUp"],
          competitive_advantage:
            "AI-powered task prioritization, simpler interface, better pricing",
        },
        value_proposition:
          "TaskFlow combines powerful project management with AI intelligence. Get more done with less overhead.",
        success_criteria: [
          "User acquisition cost < $20",
          "Churn rate < 5% monthly",
          "NPS score > 50",
          "95% feature adoption",
          "< 2 second page load",
        ],
        assumptions: [
          "Users are willing to pay for productivity tools",
          "AI features provide measurable value",
          "Market has room for new entrants",
          "Technical stack can scale",
        ],
        risks: [
          {
            risk: "High customer acquisition cost",
            severity: "medium",
            mitigation: "Focus on viral growth and referrals",
          },
          {
            risk: "Competition from established players",
            severity: "high",
            mitigation: "Differentiate with AI features and pricing",
          },
          {
            risk: "Technical scalability challenges",
            severity: "medium",
            mitigation: "Cloud-native architecture with auto-scaling",
          },
          {
            risk: "Data privacy concerns",
            severity: "high",
            mitigation: "SOC 2 compliance and encryption",
          },
        ],
      });

      mockProvider.setMockResponse(validResponse);

      const result = await agent.execute(mockProvider, {
        projectName: "TaskFlow",
        projectDescription: "Project management tool",
        analyzerOutput: mockAnalyzerOutput,
      });

      expect(result.vision).toContain("leading");
      expect(result.mission).toContain("provide");
      expect(result.business_goals).toHaveLength(4);
      expect(result.risks).toHaveLength(4);
    });

    it("should handle JSON wrapped in markdown code blocks", async () => {
      const responseWithCodeBlock = `\`\`\`json
{
  "vision": "Revolutionize project management. Make teams more productive.",
  "mission": "Provide tools that work. Help teams succeed.",
  "business_goals": [
    "Launch MVP in 3 months",
    "Get 1000 beta users",
    "Achieve product-market fit",
    "Raise seed funding"
  ],
  "problem_statement": "Teams waste time on coordination instead of execution.",
  "market_overview": {
    "target_market": "Tech startups and agencies",
    "market_size": "Growing market with $5B TAM",
    "competitors": ["Asana", "Trello"],
    "competitive_advantage": "Simpler and more affordable"
  },
  "value_proposition": "Get more done with less complexity.",
  "success_criteria": [
    "80% user satisfaction",
    "30% conversion rate",
    "< 1 minute to first value",
    "$10 CAC",
    "50% monthly growth"
  ],
  "assumptions": [
    "Users want simplicity",
    "Pricing is competitive",
    "Tech stack is reliable",
    "Market is accessible"
  ],
  "risks": [
    {"risk": "Market saturation", "severity": "medium", "mitigation": "Niche focus"},
    {"risk": "Technical debt", "severity": "low", "mitigation": "Code reviews"},
    {"risk": "Churn", "severity": "high", "mitigation": "Onboarding"},
    {"risk": "Funding", "severity": "medium", "mitigation": "Bootstrap first"}
  ]
}
\`\`\``;

      mockProvider.setMockResponse(responseWithCodeBlock);

      const result = await agent.execute(mockProvider, {
        projectName: "TestApp",
        projectDescription: "Test description",
        analyzerOutput: mockAnalyzerOutput,
      });

      expect(result.vision).toContain("Revolutionize");
      expect(result.risks).toHaveLength(4);
    });

    it("should normalize risk severity values", async () => {
      const responseWithMixedCase = JSON.stringify({
        vision: "Vision statement here. Two sentences total.",
        mission: "Mission statement here. Also two sentences.",
        business_goals: ["Goal 1", "Goal 2", "Goal 3", "Goal 4"],
        problem_statement: "Problem description",
        market_overview: {
          target_market: "Target market",
          market_size: "Large market",
          competitors: ["Comp1", "Comp2"],
          competitive_advantage: "Our advantage",
        },
        value_proposition: "Value prop",
        success_criteria: ["Metric 1", "Metric 2", "Metric 3", "Metric 4", "Metric 5"],
        assumptions: ["Assumption 1", "Assumption 2", "Assumption 3", "Assumption 4"],
        risks: [
          { risk: "Risk 1", severity: "LOW", mitigation: "Mitigation 1" },
          { risk: "Risk 2", severity: "HIGH", mitigation: "Mitigation 2" },
          { risk: "Risk 3", severity: "Medium", mitigation: "Mitigation 3" },
          { risk: "Risk 4", severity: "invalid", mitigation: "Mitigation 4" },
        ],
      });

      mockProvider.setMockResponse(responseWithMixedCase);

      const result = await agent.execute(mockProvider, {
        projectName: "Test",
        projectDescription: "Test",
        analyzerOutput: mockAnalyzerOutput,
      });

      expect(result.risks[0]?.severity).toBe("low");
      expect(result.risks[1]?.severity).toBe("high");
      expect(result.risks[2]?.severity).toBe("medium");
      expect(result.risks[3]?.severity).toBe("medium"); // defaults to medium
    });

    it("should handle non-JSON markdown response gracefully", async () => {
      // The agent now generates full Markdown which is not JSON — it should parse gracefully
      const markdownResponse = `# Business Analysis for Test\n\n## 1. Executive Summary\nTest is a project management tool. It streamlines coordination for teams.\n\n## 2. Key Assumptions\n* Target users value productivity tools\n* Teams are distributed across locations\n* Subscription pricing is acceptable for this segment\n* Technology stack can scale to 10k+ users\n\n## 3. Problem Statement\nModern teams struggle with coordinating work across tools and locations. Current solutions lack integration and clarity.\n\n## 4. Target Audience\nProject managers and team leads at small to medium tech companies.\n\n## 5. Market Opportunity\nGrowing remote work creates demand for better coordination tools.\n\n## 6. Competitive Landscape\n* Asana\n* Trello\n* Monday.com\n* ClickUp\n\n## 7. Value Proposition & Differentiation\nStreamlined AI-powered coordination reduces manual overhead. Faster workflows than competitors at competitive price point.\n\n## 8. Business Model\nSubscription-based with per-seat pricing.\n\n## 9. MVP Scope & Validation Focus\nCore task creation, assignment, and progress tracking.\n\n## 10. Risks & Challenges\n* High competition - mitigation: differentiate with AI features\n* Customer acquisition cost - mitigation: inbound marketing\n* Technical scalability - mitigation: cloud native architecture\n* User churn - mitigation: strong onboarding experience\n\n## 11. Success Metrics\n* $20 customer acquisition cost\n* 40% monthly active retention\n* NPS score above 50\n* 85% feature adoption rate\n* 2 second page load time\n\n## 12. Recommended Next Steps\n1. Validate MVP with 10-20 target users.\n2. Measure core workflow completion rates.\n3. Iterate on key pain points before expanding.\n\n## Key Inputs for Downstream Planning\n* **Core Problem:** Team coordination friction\n* **Primary User:** Project managers\n* **Core Value Proposition:** Streamlined coordination\n* **Primary Business Model:** Subscription\n* **MVP Focus:** Task management and tracking\n* **Critical Assumptions:** Users value simplicity\n* **Critical Risks or Constraints:** High competition`;

      mockProvider.setMockResponse(markdownResponse);

      const result = await agent.execute(mockProvider, {
        projectName: "Test",
        projectDescription: "Test",
        analyzerOutput: mockAnalyzerOutput,
      });

      expect(result.rawMarkdown).toBeDefined();
      expect(result.business_goals.length).toBeGreaterThanOrEqual(4);
      expect(result.risks.length).toBeGreaterThanOrEqual(4);
    });
  });

  describe("validation", () => {
    it("should reject business_goals with less than 4 items", async () => {
      const invalidResponse = JSON.stringify({
        vision: "Vision statement. Two sentences.",
        mission: "Mission statement. Also two.",
        business_goals: ["Goal 1", "Goal 2"], // Only 2
        problem_statement: "Problem",
        market_overview: {
          target_market: "Market",
          market_size: "Size",
          competitors: ["Comp1"],
          competitive_advantage: "Advantage",
        },
        value_proposition: "Value",
        success_criteria: ["C1", "C2", "C3", "C4", "C5"],
        assumptions: ["A1", "A2", "A3", "A4"],
        risks: [
          { risk: "R1", severity: "low", mitigation: "M1" },
          { risk: "R2", severity: "medium", mitigation: "M2" },
          { risk: "R3", severity: "high", mitigation: "M3" },
          { risk: "R4", severity: "low", mitigation: "M4" },
        ],
      });

      mockProvider.setMockResponse(invalidResponse);

      await expect(
        agent.execute(mockProvider, {
          projectName: "Test",
          projectDescription: "Test",
          analyzerOutput: mockAnalyzerOutput,
        })
      ).rejects.toThrow("business_goals must have 4-6 items");
    });

    it("should reject empty assumptions array", async () => {
      const invalidResponse = JSON.stringify({
        vision: "Vision statement. Two sentences.",
        mission: "Mission statement. Also two.",
        business_goals: ["Goal 1", "Goal 2", "Goal 3", "Goal 4"],
        problem_statement: "Problem",
        market_overview: {
          target_market: "Market",
          market_size: "Size",
          competitors: ["Comp1"],
          competitive_advantage: "Advantage",
        },
        value_proposition: "Value",
        success_criteria: ["C1", "C2", "C3", "C4", "C5"],
        assumptions: [], // Empty
        risks: [
          { risk: "R1", severity: "low", mitigation: "M1" },
          { risk: "R2", severity: "medium", mitigation: "M2" },
          { risk: "R3", severity: "high", mitigation: "M3" },
          { risk: "R4", severity: "low", mitigation: "M4" },
        ],
      });

      mockProvider.setMockResponse(invalidResponse);

      await expect(
        agent.execute(mockProvider, {
          projectName: "Test",
          projectDescription: "Test",
          analyzerOutput: mockAnalyzerOutput,
        })
      ).rejects.toThrow("assumptions must have at least 1 item");
    });

    it("should reject risks with wrong count", async () => {
      const invalidResponse = JSON.stringify({
        vision: "Vision statement. Two sentences.",
        mission: "Mission statement. Also two.",
        business_goals: ["Goal 1", "Goal 2", "Goal 3", "Goal 4"],
        problem_statement: "Problem",
        market_overview: {
          target_market: "Market",
          market_size: "Size",
          competitors: ["Comp1"],
          competitive_advantage: "Advantage",
        },
        value_proposition: "Value",
        success_criteria: ["C1", "C2", "C3", "C4", "C5"],
        assumptions: ["A1", "A2", "A3", "A4"],
        risks: [
          { risk: "R1", severity: "low", mitigation: "M1" },
          { risk: "R2", severity: "medium", mitigation: "M2" },
        ], // Only 2
      });

      mockProvider.setMockResponse(invalidResponse);

      await expect(
        agent.execute(mockProvider, {
          projectName: "Test",
          projectDescription: "Test",
          analyzerOutput: mockAnalyzerOutput,
        })
      ).rejects.toThrow("risks must have 4-6 items");
    });
  });

  describe("getTokenEstimate", () => {
    it("should provide token estimates", () => {
      const estimate = agent.getTokenEstimate({
        projectName: "Test Project",
        projectDescription: "This is a test",
        analyzerOutput: mockAnalyzerOutput,
      });

      expect(estimate).toHaveProperty("input");
      expect(estimate).toHaveProperty("output");
      expect(estimate.input).toBeGreaterThan(0);
      expect(estimate.output).toBeGreaterThanOrEqual(800);
    });

    it("should scale estimates with input size", () => {
      const shortEstimate = agent.getTokenEstimate({
        projectName: "App",
        projectDescription: "Simple",
        analyzerOutput: mockAnalyzerOutput,
      });

      const longEstimate = agent.getTokenEstimate({
        projectName: "Complex Enterprise Application",
        projectDescription:
          "This is a very long and detailed description with lots of information",
        analyzerOutput: mockAnalyzerOutput,
      });

      expect(longEstimate.input).toBeGreaterThan(shortEstimate.input);
    });
  });
});
