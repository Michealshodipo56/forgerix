import { describe, it, expect, vi, beforeEach } from "vitest";

import type { AIProvider } from "../ai/types";

import type { AnalyzerOutput } from "./analyzer-agent";
import type { BusinessAnalysisOutput } from "./business-analysis-agent";
import type { PRDOutput } from "./prd-agent";
import { UserStoriesAgent } from "./user-stories-agent";

describe("UserStoriesAgent", () => {
  let agent: UserStoriesAgent;
  let mockAIProvider: AIProvider;

  const mockAnalyzerOutput: AnalyzerOutput = {
    project_type: "SaaS",
    description: "AI-powered project documentation generator",
    problem_statement: "Developers waste time on documentation",
    target_users: ["Software Developers", "Product Managers", "Technical Writers"],
    core_features: [
      "Generate PRDs",
      "Create architecture docs",
      "Export to multiple formats",
      "AI-powered analysis",
    ],
    similar_products: ["Notion AI", "GitHub Copilot Docs"],
    complexity: "high",
    tech_suggestions: ["React", "Node.js", "PostgreSQL", "OpenAI API"],
    name_suggestions: ["PromptForge", "DocuGen", "BlueprintAI"],
  };

  const mockBusinessAnalysisOutput: BusinessAnalysisOutput = {
    vision: "Empower developers with AI-assisted documentation",
    mission: "Make software documentation effortless",
    problem_statement: "Manual documentation is time-consuming",
    value_proposition: "Generate production-ready docs in minutes",
    business_goals: [
      "Achieve 1000 users in 6 months",
      "Reduce documentation time by 70%",
      "Maintain 95% user satisfaction",
      "Generate $50k MRR in year 1",
    ],
    market_overview: {
      target_market: "Software development teams",
      market_size: "$5B documentation tools market",
      competitors: ["Notion", "Confluence", "Coda"],
      competitive_advantage: "AI-first approach with instant generation",
    },
    success_criteria: [
      "10,000 documents generated per month",
      "NPS score above 50",
      "< 2 second generation time",
      "95% document acceptance rate",
      "80% user retention after 3 months",
    ],
    assumptions: [
      "Users have OpenAI API access",
      "Teams use modern development practices",
      "Budget allocated for documentation tools",
    ],
    risks: [
      {
        risk: "AI generation quality issues",
        severity: "high",
        mitigation: "Implement validation and human review",
      },
      {
        risk: "API cost escalation",
        severity: "medium",
        mitigation: "Implement caching and token optimization",
      },
    ],
  };

  const mockPRDOutput: PRDOutput = {
    title: "PromptForge - Product Requirements Document",
    overview: "AI-powered platform for generating software project documentation.",
    goals: [
      "Enable rapid documentation generation",
      "Reduce manual writing by 70%",
      "Maintain professional quality",
    ],
    user_stories: [
      "As a developer, I want to generate PRDs so that I can start projects faster",
      "As a product manager, I want to create user stories so that my team has clear requirements",
    ],
    functional_requirements: [
      "System must generate PRDs from text input",
      "System must support multiple export formats",
      "System must validate generated content",
      "System must allow regeneration of documents",
      "System must track generation history",
    ],
    non_functional_requirements: [
      "API response time < 200ms",
      "Support 1000 concurrent users",
      "99.9% uptime SLA",
      "GDPR compliant data storage",
    ],
    out_of_scope: [
      "Real-time collaboration",
      "Mobile native apps",
      "Enterprise SSO",
    ],
    assumptions: [
      "Users have modern browsers",
      "Internet connectivity available",
      "OpenAI API accessible",
    ],
    success_metrics: [
      "< 2 second page load time",
      "80% feature adoption rate",
      "NPS score > 50",
      "< $25 customer acquisition cost",
    ],
  };

  beforeEach(() => {
    agent = new UserStoriesAgent();
    mockAIProvider = {
      name: "test-provider",
      generate: vi.fn(),
    };
  });

  describe("execute", () => {
    it("should generate valid user stories output", async () => {
      const mockResponse = {
        personas: [
          {
            name: "Sarah",
            role: "Product Manager",
            goals: ["Deliver projects on time", "Coordinate team efficiently"],
            pain_points: ["Manual status updates", "Scattered information"],
            tech_proficiency: "high",
          },
          {
            name: "Mike",
            role: "Software Developer",
            goals: ["Write quality code", "Meet deadlines"],
            pain_points: ["Unclear requirements", "Outdated documentation"],
            tech_proficiency: "high",
          },
          {
            name: "Lisa",
            role: "Technical Writer",
            goals: ["Create clear documentation", "Maintain consistency"],
            pain_points: ["Manual formatting", "Version tracking"],
            tech_proficiency: "medium",
          },
        ],
        epics: [
          {
            name: "User Authentication",
            description: "User registration, login, and account management",
            stories_count: 3,
          },
          {
            name: "Project Management",
            description: "Create and manage documentation projects",
            stories_count: 4,
          },
          {
            name: "Document Generation",
            description: "AI-powered document creation and editing",
            stories_count: 5,
          },
          {
            name: "Export & Sharing",
            description: "Export documents in various formats",
            stories_count: 2,
          },
        ],
        stories: [
          {
            id: "US-001",
            title: "Create Account",
            story:
              "As a Software Developer, I want to create an account so that I can save my projects",
            persona: "Mike",
            epic: "User Authentication",
            priority: "critical",
            story_points: 3,
            acceptance_criteria: [
              "User can register with email and password",
              "System validates email format",
              "Password must be at least 8 characters",
              "User receives confirmation email",
              "Account is activated after email confirmation",
            ],
          },
          {
            id: "US-002",
            title: "Sign In",
            story:
              "As a Product Manager, I want to sign in securely so that I can access my saved projects",
            persona: "Sarah",
            epic: "User Authentication",
            priority: "critical",
            story_points: 2,
            acceptance_criteria: [
              "User can enter email and password",
              "System validates credentials",
              "Invalid credentials show error message",
              "Session persists for 30 days",
            ],
          },
          {
            id: "US-003",
            title: "Reset Password",
            story:
              "As a Technical Writer, I want to reset my password so that I can regain account access",
            persona: "Lisa",
            epic: "User Authentication",
            priority: "high",
            story_points: 3,
            acceptance_criteria: [
              "User can request password reset via email",
              "System sends reset link within 5 minutes",
              "Reset link expires after 1 hour",
              "User can set new password meeting security requirements",
            ],
          },
          {
            id: "US-004",
            title: "Create Project",
            story:
              "As a Product Manager, I want to create a new project so that I can organize my documentation",
            persona: "Sarah",
            epic: "Project Management",
            priority: "critical",
            story_points: 5,
            acceptance_criteria: [
              "User can enter project name (max 100 characters)",
              "User can add project description (max 500 characters)",
              "Project appears in user's dashboard immediately",
              "System generates unique project ID",
              "User is redirected to project page after creation",
            ],
          },
          {
            id: "US-005",
            title: "View Projects",
            story:
              "As a Software Developer, I want to view all my projects so that I can continue working",
            persona: "Mike",
            epic: "Project Management",
            priority: "critical",
            story_points: 3,
            acceptance_criteria: [
              "User sees list of all projects on dashboard",
              "Projects display name, description, and last modified date",
              "List supports pagination for more than 20 projects",
              "User can click project to open it",
            ],
          },
          {
            id: "US-006",
            title: "Edit Project",
            story:
              "As a Technical Writer, I want to edit project details so that information stays current",
            persona: "Lisa",
            epic: "Project Management",
            priority: "high",
            story_points: 3,
            acceptance_criteria: [
              "User can click edit button on project",
              "Form pre-fills with current project data",
              "User can modify name and description",
              "Changes save immediately",
              "Updated timestamp reflects modification",
            ],
          },
          {
            id: "US-007",
            title: "Delete Project",
            story:
              "As a Product Manager, I want to delete projects so that I can remove outdated work",
            persona: "Sarah",
            epic: "Project Management",
            priority: "medium",
            story_points: 2,
            acceptance_criteria: [
              "User sees delete button on project",
              "System shows confirmation dialog before deletion",
              "Project and all documents are permanently removed",
              "User receives deletion confirmation message",
            ],
          },
          {
            id: "US-008",
            title: "Generate PRD",
            story:
              "As a Product Manager, I want to generate a PRD so that I have clear requirements",
            persona: "Sarah",
            epic: "Document Generation",
            priority: "critical",
            story_points: 8,
            acceptance_criteria: [
              "User can input project description (500-2000 characters)",
              "System generates PRD within 10 seconds",
              "PRD includes all required sections",
              "User can preview PRD before saving",
              "PRD is saved to project automatically",
            ],
          },
          {
            id: "US-009",
            title: "Generate User Stories",
            story:
              "As a Software Developer, I want to generate user stories so that I understand requirements",
            persona: "Mike",
            epic: "Document Generation",
            priority: "high",
            story_points: 8,
            acceptance_criteria: [
              "System generates 12-20 user stories",
              "Each story includes acceptance criteria",
              "Stories are organized into epics",
              "Stories include story point estimates",
              "User can edit generated stories",
            ],
          },
          {
            id: "US-010",
            title: "Generate Architecture",
            story:
              "As a Software Developer, I want architecture documentation so that I can design the system",
            persona: "Mike",
            epic: "Document Generation",
            priority: "high",
            story_points: 8,
            acceptance_criteria: [
              "System generates architecture diagram description",
              "Document includes technology stack recommendations",
              "Scalability considerations are included",
              "Security architecture is documented",
            ],
          },
          {
            id: "US-011",
            title: "Edit Generated Document",
            story:
              "As a Technical Writer, I want to edit generated documents so that I can refine content",
            persona: "Lisa",
            epic: "Document Generation",
            priority: "high",
            story_points: 5,
            acceptance_criteria: [
              "User can click edit button on any document",
              "Document opens in rich text editor",
              "Changes auto-save every 5 seconds",
              "User can see last saved timestamp",
              "User can revert to previous version",
            ],
          },
          {
            id: "US-012",
            title: "Regenerate Document",
            story:
              "As a Product Manager, I want to regenerate documents so that I can improve quality",
            persona: "Sarah",
            epic: "Document Generation",
            priority: "medium",
            story_points: 5,
            acceptance_criteria: [
              "User can click regenerate button",
              "System creates new version without deleting old one",
              "User can compare old and new versions",
              "User can choose which version to keep",
            ],
          },
          {
            id: "US-013",
            title: "Export as Markdown",
            story:
              "As a Software Developer, I want to export as Markdown so that I can use docs in my repo",
            persona: "Mike",
            epic: "Export & Sharing",
            priority: "high",
            story_points: 3,
            acceptance_criteria: [
              "User can click export button and select Markdown",
              "System generates valid Markdown file",
              "File downloads automatically",
              "Formatting is preserved in Markdown",
            ],
          },
          {
            id: "US-014",
            title: "Export as PDF",
            story:
              "As a Technical Writer, I want to export as PDF so that I can share with stakeholders",
            persona: "Lisa",
            epic: "Export & Sharing",
            priority: "medium",
            story_points: 5,
            acceptance_criteria: [
              "User can select PDF export option",
              "PDF generates within 5 seconds",
              "PDF includes table of contents",
              "PDF maintains professional formatting",
              "PDF is downloadable immediately",
            ],
          },
        ],
        sprint_suggestions: [
          {
            sprint_number: 1,
            story_ids: ["US-001", "US-002", "US-004", "US-005"],
            total_points: 13,
            focus: "Core authentication and project management functionality",
          },
          {
            sprint_number: 2,
            story_ids: ["US-008", "US-003"],
            total_points: 11,
            focus: "PRD generation and password recovery",
          },
          {
            sprint_number: 3,
            story_ids: ["US-009", "US-010", "US-006"],
            total_points: 19,
            focus: "User stories and architecture generation with project editing",
          },
          {
            sprint_number: 4,
            story_ids: ["US-011", "US-013", "US-012"],
            total_points: 13,
            focus: "Document editing, regeneration, and Markdown export",
          },
        ],
      };

      vi.mocked(mockAIProvider.generate).mockResolvedValueOnce({
        content: JSON.stringify(mockResponse),
        usage: { promptTokens: 1500, completionTokens: 1300, totalTokens: 2800 },
      });

      const result = await agent.execute(mockAIProvider, {
        projectName: "PromptForge",
        projectDescription: "AI documentation generator",
        analyzerOutput: mockAnalyzerOutput,
        businessAnalysisOutput: mockBusinessAnalysisOutput,
        prdOutput: mockPRDOutput,
      });

      expect(result.personas).toHaveLength(3);
      expect(result.epics).toHaveLength(4);
      expect(result.stories).toHaveLength(14);
      expect(result.sprint_suggestions).toHaveLength(4);
    });

    it("should validate persona count (3-5)", async () => {
      const invalidResponse = {
        personas: [
          {
            name: "Sarah",
            role: "PM",
            goals: ["Goal 1", "Goal 2"],
            pain_points: ["Pain 1", "Pain 2"],
            tech_proficiency: "high",
          },
        ], // Only 1 persona (min is 3)
        epics: [
          { name: "Epic 1", description: "Description", stories_count: 1 },
          { name: "Epic 2", description: "Description", stories_count: 1 },
          { name: "Epic 3", description: "Description", stories_count: 1 },
          { name: "Epic 4", description: "Description", stories_count: 1 },
        ],
        stories: Array(12)
          .fill(null)
          .map((_, i) => ({
            id: `US-${String(i + 1).padStart(3, "0")}`,
            title: "Title",
            story: "As a user, I want to do something so that I get value",
            persona: "Sarah",
            epic: "Epic 1",
            priority: "high",
            story_points: 3,
            acceptance_criteria: ["Criteria 1", "Criteria 2", "Criteria 3"],
          })),
        sprint_suggestions: [
          { sprint_number: 1, story_ids: ["US-001"], total_points: 3, focus: "Focus" },
          { sprint_number: 2, story_ids: ["US-002"], total_points: 3, focus: "Focus" },
          { sprint_number: 3, story_ids: ["US-003"], total_points: 3, focus: "Focus" },
        ],
      };

      vi.mocked(mockAIProvider.generate).mockResolvedValueOnce({
        content: JSON.stringify(invalidResponse),
        usage: { promptTokens: 1500, completionTokens: 1300, totalTokens: 2800 },
      });

      await expect(
        agent.execute(mockAIProvider, {
          projectName: "Test",
          projectDescription: "Test",
          analyzerOutput: mockAnalyzerOutput,
          businessAnalysisOutput: mockBusinessAnalysisOutput,
          prdOutput: mockPRDOutput,
        })
      ).rejects.toThrow("personas must have 3-5 items");
    });

    it("should validate tech_proficiency values", async () => {
      const invalidResponse = {
        personas: [
          {
            name: "Sarah",
            role: "PM",
            goals: ["Goal 1", "Goal 2"],
            pain_points: ["Pain 1", "Pain 2"],
            tech_proficiency: "expert", // Invalid value
          },
          {
            name: "Mike",
            role: "Dev",
            goals: ["Goal 1", "Goal 2"],
            pain_points: ["Pain 1", "Pain 2"],
            tech_proficiency: "medium",
          },
          {
            name: "Lisa",
            role: "Writer",
            goals: ["Goal 1", "Goal 2"],
            pain_points: ["Pain 1", "Pain 2"],
            tech_proficiency: "low",
          },
        ],
        epics: [
          { name: "Epic 1", description: "Description", stories_count: 1 },
          { name: "Epic 2", description: "Description", stories_count: 1 },
          { name: "Epic 3", description: "Description", stories_count: 1 },
          { name: "Epic 4", description: "Description", stories_count: 1 },
        ],
        stories: Array(12)
          .fill(null)
          .map((_, i) => ({
            id: `US-${String(i + 1).padStart(3, "0")}`,
            title: "Title",
            story: "As a user, I want to do something so that I get value",
            persona: "Sarah",
            epic: "Epic 1",
            priority: "high",
            story_points: 3,
            acceptance_criteria: ["Criteria 1", "Criteria 2", "Criteria 3"],
          })),
        sprint_suggestions: [
          { sprint_number: 1, story_ids: ["US-001"], total_points: 3, focus: "Focus" },
          { sprint_number: 2, story_ids: ["US-002"], total_points: 3, focus: "Focus" },
          { sprint_number: 3, story_ids: ["US-003"], total_points: 3, focus: "Focus" },
        ],
      };

      vi.mocked(mockAIProvider.generate).mockResolvedValueOnce({
        content: JSON.stringify(invalidResponse),
        usage: { promptTokens: 1500, completionTokens: 1300, totalTokens: 2800 },
      });

      await expect(
        agent.execute(mockAIProvider, {
          projectName: "Test",
          projectDescription: "Test",
          analyzerOutput: mockAnalyzerOutput,
          businessAnalysisOutput: mockBusinessAnalysisOutput,
          prdOutput: mockPRDOutput,
        })
      ).rejects.toThrow('tech_proficiency must be exactly "low", "medium", or "high"');
    });

    it("should validate story ID format", async () => {
      const invalidResponse = {
        personas: [
          {
            name: "Sarah",
            role: "PM",
            goals: ["Goal 1", "Goal 2"],
            pain_points: ["Pain 1", "Pain 2"],
            tech_proficiency: "high",
          },
          {
            name: "Mike",
            role: "Dev",
            goals: ["Goal 1", "Goal 2"],
            pain_points: ["Pain 1", "Pain 2"],
            tech_proficiency: "medium",
          },
          {
            name: "Lisa",
            role: "Writer",
            goals: ["Goal 1", "Goal 2"],
            pain_points: ["Pain 1", "Pain 2"],
            tech_proficiency: "low",
          },
        ],
        epics: [
          { name: "Epic 1", description: "Description", stories_count: 1 },
          { name: "Epic 2", description: "Description", stories_count: 1 },
          { name: "Epic 3", description: "Description", stories_count: 1 },
          { name: "Epic 4", description: "Description", stories_count: 1 },
        ],
        stories: [
          {
            id: "STORY-1", // Invalid format
            title: "Title",
            story: "As a user, I want to do something so that I get value",
            persona: "Sarah",
            epic: "Epic 1",
            priority: "high",
            story_points: 3,
            acceptance_criteria: ["Criteria 1", "Criteria 2", "Criteria 3"],
          },
          ...Array(11)
            .fill(null)
            .map((_, i) => ({
              id: `US-${String(i + 2).padStart(3, "0")}`,
              title: "Title",
              story: "As a user, I want to do something so that I get value",
              persona: "Mike",
              epic: "Epic 2",
              priority: "medium",
              story_points: 2,
              acceptance_criteria: ["Criteria 1", "Criteria 2", "Criteria 3"],
            })),
        ],
        sprint_suggestions: [
          { sprint_number: 1, story_ids: ["STORY-1"], total_points: 3, focus: "Focus" },
          { sprint_number: 2, story_ids: ["US-002"], total_points: 2, focus: "Focus" },
          { sprint_number: 3, story_ids: ["US-003"], total_points: 2, focus: "Focus" },
        ],
      };

      vi.mocked(mockAIProvider.generate).mockResolvedValueOnce({
        content: JSON.stringify(invalidResponse),
        usage: { promptTokens: 1500, completionTokens: 1300, totalTokens: 2800 },
      });

      await expect(
        agent.execute(mockAIProvider, {
          projectName: "Test",
          projectDescription: "Test",
          analyzerOutput: mockAnalyzerOutput,
          businessAnalysisOutput: mockBusinessAnalysisOutput,
          prdOutput: mockPRDOutput,
        })
      ).rejects.toThrow('id must follow format "US-XXX"');
    });

    it("should validate story format", async () => {
      const invalidResponse = {
        personas: [
          {
            name: "Sarah",
            role: "PM",
            goals: ["Goal 1", "Goal 2"],
            pain_points: ["Pain 1", "Pain 2"],
            tech_proficiency: "high",
          },
          {
            name: "Mike",
            role: "Dev",
            goals: ["Goal 1", "Goal 2"],
            pain_points: ["Pain 1", "Pain 2"],
            tech_proficiency: "medium",
          },
          {
            name: "Lisa",
            role: "Writer",
            goals: ["Goal 1", "Goal 2"],
            pain_points: ["Pain 1", "Pain 2"],
            tech_proficiency: "low",
          },
        ],
        epics: [
          { name: "Epic 1", description: "Description", stories_count: 1 },
          { name: "Epic 2", description: "Description", stories_count: 1 },
          { name: "Epic 3", description: "Description", stories_count: 1 },
          { name: "Epic 4", description: "Description", stories_count: 1 },
        ],
        stories: [
          {
            id: "US-001",
            title: "Title",
            story: "User wants to login", // Invalid format (missing "As a", "I want", "so that")
            persona: "Sarah",
            epic: "Epic 1",
            priority: "high",
            story_points: 3,
            acceptance_criteria: ["Criteria 1", "Criteria 2", "Criteria 3"],
          },
          ...Array(11)
            .fill(null)
            .map((_, i) => ({
              id: `US-${String(i + 2).padStart(3, "0")}`,
              title: "Title",
              story: "As a user, I want to do something so that I get value",
              persona: "Mike",
              epic: "Epic 2",
              priority: "medium",
              story_points: 2,
              acceptance_criteria: ["Criteria 1", "Criteria 2", "Criteria 3"],
            })),
        ],
        sprint_suggestions: [
          { sprint_number: 1, story_ids: ["US-001"], total_points: 3, focus: "Focus" },
          { sprint_number: 2, story_ids: ["US-002"], total_points: 2, focus: "Focus" },
          { sprint_number: 3, story_ids: ["US-003"], total_points: 2, focus: "Focus" },
        ],
      };

      vi.mocked(mockAIProvider.generate).mockResolvedValueOnce({
        content: JSON.stringify(invalidResponse),
        usage: { promptTokens: 1500, completionTokens: 1300, totalTokens: 2800 },
      });

      await expect(
        agent.execute(mockAIProvider, {
          projectName: "Test",
          projectDescription: "Test",
          analyzerOutput: mockAnalyzerOutput,
          businessAnalysisOutput: mockBusinessAnalysisOutput,
          prdOutput: mockPRDOutput,
        })
      ).rejects.toThrow('story must follow format: "As a [role], I want [action] so that [benefit]"');
    });

    it("should validate story points are Fibonacci numbers", async () => {
      const invalidResponse = {
        personas: [
          {
            name: "Sarah",
            role: "PM",
            goals: ["Goal 1", "Goal 2"],
            pain_points: ["Pain 1", "Pain 2"],
            tech_proficiency: "high",
          },
          {
            name: "Mike",
            role: "Dev",
            goals: ["Goal 1", "Goal 2"],
            pain_points: ["Pain 1", "Pain 2"],
            tech_proficiency: "medium",
          },
          {
            name: "Lisa",
            role: "Writer",
            goals: ["Goal 1", "Goal 2"],
            pain_points: ["Pain 1", "Pain 2"],
            tech_proficiency: "low",
          },
        ],
        epics: [
          { name: "Epic 1", description: "Description", stories_count: 1 },
          { name: "Epic 2", description: "Description", stories_count: 1 },
          { name: "Epic 3", description: "Description", stories_count: 1 },
          { name: "Epic 4", description: "Description", stories_count: 1 },
        ],
        stories: [
          {
            id: "US-001",
            title: "Title",
            story: "As a user, I want to do something so that I get value",
            persona: "Sarah",
            epic: "Epic 1",
            priority: "high",
            story_points: 7, // Invalid (not Fibonacci)
            acceptance_criteria: ["Criteria 1", "Criteria 2", "Criteria 3"],
          },
          ...Array(11)
            .fill(null)
            .map((_, i) => ({
              id: `US-${String(i + 2).padStart(3, "0")}`,
              title: "Title",
              story: "As a user, I want to do something so that I get value",
              persona: "Mike",
              epic: "Epic 2",
              priority: "medium",
              story_points: 2,
              acceptance_criteria: ["Criteria 1", "Criteria 2", "Criteria 3"],
            })),
        ],
        sprint_suggestions: [
          { sprint_number: 1, story_ids: ["US-001"], total_points: 7, focus: "Focus" },
          { sprint_number: 2, story_ids: ["US-002"], total_points: 2, focus: "Focus" },
          { sprint_number: 3, story_ids: ["US-003"], total_points: 2, focus: "Focus" },
        ],
      };

      vi.mocked(mockAIProvider.generate).mockResolvedValueOnce({
        content: JSON.stringify(invalidResponse),
        usage: { promptTokens: 1500, completionTokens: 1300, totalTokens: 2800 },
      });

      await expect(
        agent.execute(mockAIProvider, {
          projectName: "Test",
          projectDescription: "Test",
          analyzerOutput: mockAnalyzerOutput,
          businessAnalysisOutput: mockBusinessAnalysisOutput,
          prdOutput: mockPRDOutput,
        })
      ).rejects.toThrow("story_points must be a Fibonacci number: 1, 2, 3, 5, 8, or 13");
    });
  });

  describe("getTokenEstimate", () => {
    it("should estimate tokens for user stories generation", () => {
      const estimate = agent.getTokenEstimate({
        projectName: "PromptForge",
        projectDescription: "AI documentation generator",
        analyzerOutput: mockAnalyzerOutput,
        businessAnalysisOutput: mockBusinessAnalysisOutput,
        prdOutput: mockPRDOutput,
      });

      expect(estimate.input).toBeGreaterThan(1000);
      expect(estimate.output).toBe(2500);
    });
  });
});
