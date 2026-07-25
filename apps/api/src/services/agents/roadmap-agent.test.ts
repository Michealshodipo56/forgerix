import { describe, it, expect, vi, beforeEach } from "vitest";

import type { AIProvider } from "../ai/types";

import { RoadmapAgent } from "./roadmap-agent";

describe("RoadmapAgent", () => {
  let agent: RoadmapAgent;
  let mockAIProvider: AIProvider;

  beforeEach(() => {
    agent = new RoadmapAgent();
    mockAIProvider = { name: "test-provider", generate: vi.fn() };
  });

  describe("execute", () => {
    it("should generate valid roadmap", async () => {
      const mockResponse = {
        project_timeline: {
          total_duration_weeks: 20,
          phases: [
            {
              phase_number: 1,
              name: "Foundation",
              duration_weeks: 4,
              description: "Setup and core infrastructure",
              deliverables: ["Database setup", "Authentication", "Basic API", "CI/CD pipeline"],
              dependencies: ["Team hiring", "Infrastructure provisioning"],
              risks: ["Technical complexity", "Resource availability"]
            },
            {
              phase_number: 2,
              name: "Core Features",
              duration_weeks: 6,
              description: "Implement main functionality",
              deliverables: ["User management", "Project creation", "Document generation", "Basic UI"],
              dependencies: ["Phase 1 completion", "Design assets"],
              risks: ["AI integration complexity", "Performance issues"]
            },
            {
              phase_number: 3,
              name: "Advanced Features", 
              duration_weeks: 5,
              description: "Enhanced capabilities",
              deliverables: ["Export functionality", "Advanced UI", "Security features"],
              dependencies: ["Core features", "User feedback"],
              risks: ["Scope creep", "Third-party integrations"]
            },
            {
              phase_number: 4,
              name: "Launch Preparation",
              duration_weeks: 5,
              description: "Testing and deployment prep",
              deliverables: ["Testing completion", "Performance optimization", "Documentation", "Marketing site"],
              dependencies: ["All features complete", "Security audit"],
              risks: ["Performance bottlenecks", "Launch timeline"]
            }
          ]
        },
        implementation_strategy: "Agile development with 2-week sprints, focusing on MVP first then iterative improvements.",
        technical_milestones: [
          {
            name: "Database Schema Complete",
            description: "All database tables and relationships implemented",
            completion_criteria: ["Schema deployed", "Migrations working", "Test data populated"],
            estimated_effort: "2 weeks"
          },
          {
            name: "Authentication System",
            description: "User registration and login functionality",
            completion_criteria: ["JWT auth working", "Password reset", "Email verification", "Role-based access"],
            estimated_effort: "3 weeks"
          },
          {
            name: "Core API Complete",
            description: "All essential API endpoints implemented",
            completion_criteria: ["CRUD operations", "Input validation", "Error handling", "Rate limiting"],
            estimated_effort: "4 weeks"
          },
          {
            name: "AI Integration",
            description: "Document generation pipeline working",
            completion_criteria: ["OpenAI integration", "Prompt optimization", "Error handling"],
            estimated_effort: "3 weeks"
          },
          {
            name: "Frontend MVP",
            description: "Basic user interface functional",
            completion_criteria: ["All pages working", "Responsive design", "User flows complete"],
            estimated_effort: "5 weeks"
          }
        ],
        team_requirements: {
          roles_needed: ["Full-stack Developer", "Frontend Developer", "Backend Developer", "DevOps Engineer", "Product Manager"],
          team_size_recommendation: "4-6 developers plus 1 PM",
          skill_requirements: ["React/Next.js", "Node.js", "PostgreSQL", "AWS/Cloud", "AI/LLM integration"]
        },
        success_metrics: [
          "MVP delivered within 16 weeks",
          "All core features functional", 
          "< 2s page load times",
          "99% uptime during beta"
        ],
        risk_mitigation: [
          "Weekly technical reviews to catch issues early",
          "Parallel development tracks to reduce dependencies",
          "Buffer time built into each phase",
          "Regular stakeholder communication"
        ],
        deployment_strategy: "Blue-green deployment with staging environment for testing before production releases."
      };

      vi.mocked(mockAIProvider.generate).mockResolvedValueOnce({
        content: JSON.stringify(mockResponse),
        usage: { promptTokens: 2500, completionTokens: 2000, totalTokens: 4500 },
      });

      const result = await agent.execute(mockAIProvider, {
        projectName: "Test",
        projectDescription: "Test",
        analyzerOutput: {},
        prdOutput: {},
        userStoriesOutput: {},
        architectureOutput: {},
        databaseOutput: {},
        backendOutput: {},
        frontendOutput: {},
      });

      expect(result.project_timeline.phases).toHaveLength(4);
      expect(result.technical_milestones).toHaveLength(5);
      expect(result.team_requirements.roles_needed).toHaveLength(5);
    });
  });

  describe("getTokenEstimate", () => {
    it("should estimate tokens", () => {
      const estimate = agent.getTokenEstimate({
        projectName: "Test",
        projectDescription: "Test",
        analyzerOutput: {},
        prdOutput: {},
        userStoriesOutput: {},
        architectureOutput: {},
        databaseOutput: {},
        backendOutput: {},
        frontendOutput: {},
      });
      expect(estimate.input).toBe(2500);
      expect(estimate.output).toBe(2000);
    });
  });
});