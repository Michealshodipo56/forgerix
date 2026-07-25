import { describe, it, expect, vi, beforeEach } from "vitest";

import type { AIProvider } from "../ai/types";

import { ValidationAgent } from "./validation-agent";

describe("ValidationAgent", () => {
  let agent: ValidationAgent;
  let mockAIProvider: AIProvider;

  beforeEach(() => {
    agent = new ValidationAgent();
    mockAIProvider = { name: "test-provider", generate: vi.fn() };
  });

  describe("execute", () => {
    it("should generate valid validation report", async () => {
      const mockResponse = {
        overall_consistency_score: 85,
        validation_summary: "Documentation is well-structured with good consistency across most documents. Minor gaps identified in security coverage.",
        consistency_checks: [
          {
            check_name: "PRD Features Coverage in User Stories",
            status: "pass",
            details: "All PRD functional requirements have corresponding user stories",
            documents_involved: ["PRD", "User Stories"]
          },
          {
            check_name: "Database Tables Align with API Endpoints", 
            status: "pass",
            details: "API endpoints properly map to database tables with CRUD operations",
            documents_involved: ["Database", "API"]
          },
          {
            check_name: "Frontend Pages Match User Story Epics",
            status: "warning", 
            details: "Most epics covered but missing admin pages",
            documents_involved: ["Frontend", "User Stories"]
          },
          {
            check_name: "Security Measures Cover API Endpoints",
            status: "warning",
            details: "Core endpoints secured but some utility endpoints lack rate limiting",
            documents_involved: ["Security", "API"]
          },
          {
            check_name: "Architecture Supports Database Design",
            status: "pass",
            details: "Chosen architecture pattern supports the database structure",
            documents_involved: ["Architecture", "Database"]
          },
          {
            check_name: "Technology Stack Consistency",
            status: "pass",
            details: "All components use compatible versions and frameworks",
            documents_involved: ["Architecture", "Frontend", "Backend"]
          },
          {
            check_name: "Roadmap Includes All Major Features",
            status: "pass", 
            details: "All PRD features are covered in implementation phases",
            documents_involved: ["Roadmap", "PRD"]
          },
          {
            check_name: "Success Metrics Alignment",
            status: "pass",
            details: "Metrics consistent across business analysis and PRD",
            documents_involved: ["Business Analysis", "PRD"]
          }
        ],
        validation_issues: [
          {
            type: "Coverage Gap",
            severity: "minor",
            description: "Admin functionality not fully covered in user stories",
            recommendation: "Add admin user stories for complete coverage",
            affected_documents: ["User Stories", "Frontend"]
          },
          {
            type: "Security Gap", 
            severity: "minor",
            description: "Some API endpoints lack rate limiting specification",
            recommendation: "Add rate limiting details to API specification",
            affected_documents: ["API", "Security"]
          }
        ],
        completeness_analysis: {
          missing_elements: ["Admin user stories", "Rate limiting details", "Error handling documentation"],
          coverage_percentage: 92,
          recommendations: [
            "Add comprehensive admin workflows",
            "Complete API security specifications", 
            "Document error handling patterns"
          ]
        },
        quality_assessment: {
          documentation_quality: "High - well-structured and detailed",
          technical_feasibility: "High - realistic scope and technology choices", 
          implementation_readiness: "Good - minor gaps need addressing"
        },
        final_recommendations: [
          "Address admin functionality gaps in user stories and frontend design",
          "Complete API security specifications with rate limiting details",
          "Add comprehensive error handling documentation",
          "Consider adding integration testing strategy to roadmap"
        ]
      };

      vi.mocked(mockAIProvider.generate).mockResolvedValueOnce({
        content: JSON.stringify(mockResponse),
        usage: { promptTokens: 3000, completionTokens: 2500, totalTokens: 5500 },
      });

      const result = await agent.execute(mockAIProvider, {
        projectName: "Test",
        projectDescription: "Test",
        analyzerOutput: {},
        businessAnalysisOutput: {},
        prdOutput: {},
        userStoriesOutput: {},
        architectureOutput: {},
        databaseOutput: {},
        backendOutput: {},
        frontendOutput: {},
        apiOutput: {},
        securityOutput: {},
        roadmapOutput: {},
      });

      expect(result.overall_consistency_score).toBe(85);
      expect(result.consistency_checks).toHaveLength(8);
      expect(result.validation_issues).toHaveLength(2);
      expect(result.final_recommendations).toHaveLength(4);
    });
  });

  describe("getTokenEstimate", () => {
    it("should estimate tokens", () => {
      const estimate = agent.getTokenEstimate({
        projectName: "Test",
        projectDescription: "Test",
        analyzerOutput: {},
        businessAnalysisOutput: {},
        prdOutput: {},
        userStoriesOutput: {},
        architectureOutput: {},
        databaseOutput: {},
        backendOutput: {},
        frontendOutput: {},
        apiOutput: {},
        securityOutput: {},
        roadmapOutput: {},
      });
      expect(estimate.input).toBe(3000);
      expect(estimate.output).toBe(2500);
    });
  });
});