import { describe, it, expect, vi, beforeEach } from "vitest";

import type { AIProvider } from "../ai/types";

import type { AnalyzerOutput } from "./analyzer-agent";
import { ArchitectureAgent } from "./architecture-agent";
import type { BusinessAnalysisOutput } from "./business-analysis-agent";
import type { PRDOutput } from "./prd-agent";
import type { UserStoriesOutput } from "./user-stories-agent";

describe("ArchitectureAgent", () => {
  let agent: ArchitectureAgent;
  let mockAIProvider: AIProvider;

  const mockAnalyzerOutput: AnalyzerOutput = {
    project_type: "SaaS",
    description: "AI-powered project documentation generator",
    problem_statement: "Developers waste time on documentation",
    target_users: ["Software Developers", "Product Managers"],
    core_features: ["Generate PRDs", "Create architecture docs", "Export documents"],
    similar_products: ["Notion AI", "GitHub Copilot Docs"],
    complexity: "high",
    tech_suggestions: ["React", "Node.js", "PostgreSQL", "Redis"],
    name_suggestions: ["PromptForge"],
  };

  const mockBusinessAnalysisOutput: BusinessAnalysisOutput = {
    vision: "Empower developers with AI",
    mission: "Make documentation effortless",
    problem_statement: "Manual documentation is slow",
    value_proposition: "Generate docs in minutes",
    business_goals: ["Achieve 1000 users", "95% satisfaction", "$50k MRR"],
    market_overview: {
      target_market: "Software teams",
      market_size: "$5B market",
      competitors: ["Notion", "Confluence"],
      competitive_advantage: "AI-first",
    },
    success_criteria: ["10K docs/month", "NPS > 50", "< 2s generation"],
    assumptions: ["Users have API access"],
    risks: [{ risk: "AI quality", severity: "high", mitigation: "Validation" }],
  };

  const mockPRDOutput: PRDOutput = {
    title: "PromptForge PRD",
    overview: "AI documentation platform",
    goals: ["Fast generation", "High quality", "Easy export"],
    user_stories: ["As a dev, I want PRDs so that I can start faster"],
    functional_requirements: [
      "Generate PRDs",
      "Export formats",
      "User management",
      "Project management",
      "Document versioning",
    ],
    non_functional_requirements: ["< 200ms response", "99.9% uptime", "GDPR compliant", "Secure"],
    out_of_scope: ["Real-time collab", "Mobile apps"],
    assumptions: ["Modern browsers", "Internet connectivity"],
    success_metrics: ["< 2s load", "80% adoption", "NPS > 50", "< $25 CAC"],
  };

  const mockUserStoriesOutput: UserStoriesOutput = {
    personas: [
      {
        name: "Sarah",
        role: "Product Manager",
        goals: ["Deliver on time", "Clear requirements"],
        pain_points: ["Manual updates", "Scattered info"],
        tech_proficiency: "high",
      },
      {
        name: "Mike",
        role: "Developer",
        goals: ["Quality code", "Meet deadlines"],
        pain_points: ["Unclear requirements"],
        tech_proficiency: "high",
      },
      {
        name: "Lisa",
        role: "Writer",
        goals: ["Clear docs"],
        pain_points: ["Manual formatting"],
        tech_proficiency: "medium",
      },
    ],
    epics: [
      { name: "Authentication", description: "User auth", stories_count: 3 },
      { name: "Projects", description: "Project management", stories_count: 5 },
      { name: "Generation", description: "AI generation", stories_count: 6 },
      { name: "Export", description: "Export docs", stories_count: 2 },
    ],
    stories: Array(16)
      .fill(null)
      .map((_, i) => ({
        id: `US-${String(i + 1).padStart(3, "0")}`,
        title: "Story",
        story: "As a user, I want to do something so that I get value",
        persona: "Sarah",
        epic: "Authentication",
        priority: "high",
        story_points: 3,
        acceptance_criteria: ["Criteria 1", "Criteria 2", "Criteria 3"],
      })),
    sprint_suggestions: [
      { sprint_number: 1, story_ids: ["US-001", "US-002"], total_points: 6, focus: "Core" },
      { sprint_number: 2, story_ids: ["US-003", "US-004"], total_points: 6, focus: "Features" },
      { sprint_number: 3, story_ids: ["US-005"], total_points: 3, focus: "Polish" },
    ],
  };

  beforeEach(() => {
    agent = new ArchitectureAgent();
    mockAIProvider = {
      name: "test-provider",
      generate: vi.fn(),
    };
  });

  describe("execute", () => {
    it("should generate valid architecture output", async () => {
      const mockResponse = {
        architecture_pattern: "Modular Monolith",
        decision_rationale:
          "Modular Monolith chosen for faster initial development while maintaining clear boundaries. Easier deployment than microservices with option to extract services later.",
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
          search: "Elasticsearch 8",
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
          internal: [
            "Authentication API",
            "Project Management API",
            "Document Generation API",
            "Export API",
          ],
          external: ["OpenAI API", "Stripe API", "SendGrid API"],
        },
        infrastructure: {
          hosting: "AWS EC2 with Docker",
          ci_cd: "GitHub Actions",
          monitoring: "Prometheus + Grafana",
          logging: "Winston + CloudWatch",
        },
        scalability: {
          bottlenecks: [
            "AI API rate limits during peak usage",
            "Database query performance with large document sets",
            "Concurrent document generation load",
          ],
          mitigation_strategies: [
            "Implement queue system with rate limiting and retry logic",
            "Add read replicas and query caching layer",
            "Horizontal scaling of worker processes",
          ],
          scaling_approach: "Horizontal scaling with load balancer and worker pool",
        },
        security_considerations: [
          "HTTPS everywhere with TLS 1.3",
          "SQL injection prevention via parameterized queries",
          "Rate limiting: 100 requests/minute per user",
          "JWT tokens with 15-minute expiry and refresh rotation",
          "Password hashing with bcrypt (12 rounds)",
          "CORS configured for specific origins only",
        ],
      };

      vi.mocked(mockAIProvider.generate).mockResolvedValueOnce({
        content: JSON.stringify(mockResponse),
        usage: { promptTokens: 2000, completionTokens: 1800, totalTokens: 3800 },
      });

      const result = await agent.execute(mockAIProvider, {
        projectName: "PromptForge",
        projectDescription: "AI documentation generator",
        analyzerOutput: mockAnalyzerOutput,
        businessAnalysisOutput: mockBusinessAnalysisOutput,
        prdOutput: mockPRDOutput,
        userStoriesOutput: mockUserStoriesOutput,
        scaleTarget: "10K users",
      });

      expect(result.architecture_pattern).toBe("Modular Monolith");
      expect(result.frontend.framework).toBe("Next.js 14");
      expect(result.frontend.libraries).toHaveLength(4);
      expect(result.backend.libraries).toHaveLength(5);
      expect(result.apis.internal).toHaveLength(4);
      expect(result.scalability.bottlenecks).toHaveLength(3);
      expect(result.security_considerations).toHaveLength(6);
    });

    it("should validate architecture pattern", async () => {
      const invalidResponse = {
        architecture_pattern: "Random Pattern", // Invalid
        decision_rationale: "This is a good architecture. It will work well.",
        frontend: {
          framework: "React",
          libraries: ["Library1", "Library2", "Library3", "Library4"],
          state_management: "Redux",
          styling: "CSS",
        },
        backend: {
          runtime: "Node.js",
          framework: "Express",
          libraries: ["Lib1", "Lib2", "Lib3", "Lib4", "Lib5"],
        },
        database: { primary: "PostgreSQL", caching: "Redis" },
        auth: { strategy: "JWT", implementation: "Passport" },
        storage: { files: "S3" },
        apis: { internal: ["API1", "API2", "API3"], external: ["ExtAPI1"] },
        infrastructure: {
          hosting: "AWS",
          ci_cd: "GitHub",
          monitoring: "Prometheus",
          logging: "Winston",
        },
        scalability: {
          bottlenecks: ["Bottleneck1", "Bottleneck2", "Bottleneck3"],
          mitigation_strategies: ["Strategy1", "Strategy2", "Strategy3"],
          scaling_approach: "Horizontal",
        },
        security_considerations: [
          "HTTPS",
          "SQL protection",
          "Rate limiting",
          "JWT tokens",
          "Password hashing",
        ],
      };

      vi.mocked(mockAIProvider.generate).mockResolvedValueOnce({
        content: JSON.stringify(invalidResponse),
        usage: { promptTokens: 2000, completionTokens: 1800, totalTokens: 3800 },
      });

      await expect(
        agent.execute(mockAIProvider, {
          projectName: "Test",
          projectDescription: "Test",
          analyzerOutput: mockAnalyzerOutput,
          businessAnalysisOutput: mockBusinessAnalysisOutput,
          prdOutput: mockPRDOutput,
          userStoriesOutput: mockUserStoriesOutput,
        })
      ).rejects.toThrow("architecture_pattern must be one of");
    });

    it("should validate frontend libraries count (4-6)", async () => {
      const invalidResponse = {
        architecture_pattern: "Monolith",
        decision_rationale: "Simple monolith for faster development. Easy to deploy and maintain.",
        frontend: {
          framework: "React",
          libraries: ["Library1", "Library2"], // Only 2 (min is 4)
          state_management: "Redux",
          styling: "CSS",
        },
        backend: {
          runtime: "Node.js",
          framework: "Express",
          libraries: ["Lib1", "Lib2", "Lib3", "Lib4", "Lib5"],
        },
        database: { primary: "PostgreSQL", caching: "Redis" },
        auth: { strategy: "JWT", implementation: "Passport" },
        storage: { files: "S3" },
        apis: { internal: ["API1", "API2", "API3"], external: ["ExtAPI1"] },
        infrastructure: {
          hosting: "AWS",
          ci_cd: "GitHub",
          monitoring: "Prometheus",
          logging: "Winston",
        },
        scalability: {
          bottlenecks: ["Bottleneck1", "Bottleneck2", "Bottleneck3"],
          mitigation_strategies: ["Strategy1", "Strategy2", "Strategy3"],
          scaling_approach: "Horizontal",
        },
        security_considerations: [
          "HTTPS",
          "SQL protection",
          "Rate limiting",
          "JWT",
          "Password hashing",
        ],
      };

      vi.mocked(mockAIProvider.generate).mockResolvedValueOnce({
        content: JSON.stringify(invalidResponse),
        usage: { promptTokens: 2000, completionTokens: 1800, totalTokens: 3800 },
      });

      await expect(
        agent.execute(mockAIProvider, {
          projectName: "Test",
          projectDescription: "Test",
          analyzerOutput: mockAnalyzerOutput,
          businessAnalysisOutput: mockBusinessAnalysisOutput,
          prdOutput: mockPRDOutput,
          userStoriesOutput: mockUserStoriesOutput,
        })
      ).rejects.toThrow("frontend.libraries must have 4-6 items");
    });

    it("should validate backend libraries count (5-8)", async () => {
      const invalidResponse = {
        architecture_pattern: "Monolith",
        decision_rationale: "Simple monolith for development speed. Easy deployment and debugging.",
        frontend: {
          framework: "React",
          libraries: ["Lib1", "Lib2", "Lib3", "Lib4"],
          state_management: "Redux",
          styling: "CSS",
        },
        backend: {
          runtime: "Node.js",
          framework: "Express",
          libraries: ["Lib1", "Lib2"], // Only 2 (min is 5)
        },
        database: { primary: "PostgreSQL", caching: "Redis" },
        auth: { strategy: "JWT", implementation: "Passport" },
        storage: { files: "S3" },
        apis: { internal: ["API1", "API2", "API3"], external: ["ExtAPI1"] },
        infrastructure: {
          hosting: "AWS",
          ci_cd: "GitHub",
          monitoring: "Prometheus",
          logging: "Winston",
        },
        scalability: {
          bottlenecks: ["Bottleneck1", "Bottleneck2", "Bottleneck3"],
          mitigation_strategies: ["Strategy1", "Strategy2", "Strategy3"],
          scaling_approach: "Horizontal",
        },
        security_considerations: [
          "HTTPS",
          "SQL protection",
          "Rate limiting",
          "JWT",
          "Password hashing",
        ],
      };

      vi.mocked(mockAIProvider.generate).mockResolvedValueOnce({
        content: JSON.stringify(invalidResponse),
        usage: { promptTokens: 2000, completionTokens: 1800, totalTokens: 3800 },
      });

      await expect(
        agent.execute(mockAIProvider, {
          projectName: "Test",
          projectDescription: "Test",
          analyzerOutput: mockAnalyzerOutput,
          businessAnalysisOutput: mockBusinessAnalysisOutput,
          prdOutput: mockPRDOutput,
          userStoriesOutput: mockUserStoriesOutput,
        })
      ).rejects.toThrow("backend.libraries must have 5-8 items");
    });

    it("should validate internal APIs count (3-6)", async () => {
      const invalidResponse = {
        architecture_pattern: "Monolith",
        decision_rationale: "Monolith for simplicity and faster iteration. Single deployment unit.",
        frontend: {
          framework: "React",
          libraries: ["Lib1", "Lib2", "Lib3", "Lib4"],
          state_management: "Redux",
          styling: "CSS",
        },
        backend: {
          runtime: "Node.js",
          framework: "Express",
          libraries: ["Lib1", "Lib2", "Lib3", "Lib4", "Lib5"],
        },
        database: { primary: "PostgreSQL", caching: "Redis" },
        auth: { strategy: "JWT", implementation: "Passport" },
        storage: { files: "S3" },
        apis: {
          internal: ["API1", "API2"], // Only 2 (min is 3)
          external: ["ExtAPI1"],
        },
        infrastructure: {
          hosting: "AWS",
          ci_cd: "GitHub",
          monitoring: "Prometheus",
          logging: "Winston",
        },
        scalability: {
          bottlenecks: ["Bottleneck1", "Bottleneck2", "Bottleneck3"],
          mitigation_strategies: ["Strategy1", "Strategy2", "Strategy3"],
          scaling_approach: "Horizontal",
        },
        security_considerations: [
          "HTTPS",
          "SQL protection",
          "Rate limiting",
          "JWT",
          "Password hashing",
        ],
      };

      vi.mocked(mockAIProvider.generate).mockResolvedValueOnce({
        content: JSON.stringify(invalidResponse),
        usage: { promptTokens: 2000, completionTokens: 1800, totalTokens: 3800 },
      });

      await expect(
        agent.execute(mockAIProvider, {
          projectName: "Test",
          projectDescription: "Test",
          analyzerOutput: mockAnalyzerOutput,
          businessAnalysisOutput: mockBusinessAnalysisOutput,
          prdOutput: mockPRDOutput,
          userStoriesOutput: mockUserStoriesOutput,
        })
      ).rejects.toThrow("apis.internal must have 3-6 items");
    });

    it("should validate security considerations count (5-8)", async () => {
      const invalidResponse = {
        architecture_pattern: "Monolith",
        decision_rationale: "Monolith chosen for simplicity and rapid development. Easy to maintain.",
        frontend: {
          framework: "React",
          libraries: ["Lib1", "Lib2", "Lib3", "Lib4"],
          state_management: "Redux",
          styling: "CSS",
        },
        backend: {
          runtime: "Node.js",
          framework: "Express",
          libraries: ["Lib1", "Lib2", "Lib3", "Lib4", "Lib5"],
        },
        database: { primary: "PostgreSQL", caching: "Redis" },
        auth: { strategy: "JWT", implementation: "Passport" },
        storage: { files: "S3" },
        apis: { internal: ["API1", "API2", "API3"], external: ["ExtAPI1"] },
        infrastructure: {
          hosting: "AWS",
          ci_cd: "GitHub",
          monitoring: "Prometheus",
          logging: "Winston",
        },
        scalability: {
          bottlenecks: ["Bottleneck1", "Bottleneck2", "Bottleneck3"],
          mitigation_strategies: ["Strategy1", "Strategy2", "Strategy3"],
          scaling_approach: "Horizontal",
        },
        security_considerations: ["HTTPS", "SQL protection"], // Only 2 (min is 5)
      };

      vi.mocked(mockAIProvider.generate).mockResolvedValueOnce({
        content: JSON.stringify(invalidResponse),
        usage: { promptTokens: 2000, completionTokens: 1800, totalTokens: 3800 },
      });

      await expect(
        agent.execute(mockAIProvider, {
          projectName: "Test",
          projectDescription: "Test",
          analyzerOutput: mockAnalyzerOutput,
          businessAnalysisOutput: mockBusinessAnalysisOutput,
          prdOutput: mockPRDOutput,
          userStoriesOutput: mockUserStoriesOutput,
        })
      ).rejects.toThrow("security_considerations must have 5-8 items");
    });
  });

  describe("getTokenEstimate", () => {
    it("should estimate tokens for architecture generation", () => {
      const estimate = agent.getTokenEstimate({
        projectName: "PromptForge",
        projectDescription: "AI documentation generator",
        analyzerOutput: mockAnalyzerOutput,
        businessAnalysisOutput: mockBusinessAnalysisOutput,
        prdOutput: mockPRDOutput,
        userStoriesOutput: mockUserStoriesOutput,
        scaleTarget: "10K users",
      });

      expect(estimate.input).toBeGreaterThan(1000);
      // Stories are not an architecture prompt dependency and must not inflate its estimate.
      expect(estimate).toEqual(agent.getTokenEstimate({
        projectName: "PromptForge",
        projectDescription: "AI documentation generator",
        analyzerOutput: mockAnalyzerOutput,
        businessAnalysisOutput: mockBusinessAnalysisOutput,
        prdOutput: mockPRDOutput,
        scaleTarget: "10K users",
      }));
      expect(estimate.output).toBe(1800);
    });
  });
});

describe("architecture Markdown contract", () => {
  const handoff = [
    ["Architectural Style", "A single Next.js application and PostgreSQL"],
    ["Core Components", "Browser, Next.js application, PostgreSQL store"],
    ["Component Responsibilities", "The server owns checks and loans; the browser renders them."],
    ["Data Stores", "PostgreSQL holds copies and active loans."],
    ["Communication Patterns", "Browser HTTPS requests, transactional database writes."],
    ["External Integrations", "None; the library is private and self-contained."],
    ["Critical Runtime Flows", "Check out and return a copy under one transaction."],
    ["Authentication & Authorization Model", "Librarian writes, member read-only access."],
    ["Asynchronous Processing", "None; overdue state is derived from due dates."],
    ["Key Architecture Decisions", "Avoid separate services for this small project."],
    ["Critical Technical Constraints", "Reject overlapping active loans."],
    ["Architecture Risks / Open Decisions", "Confirm backup owner before release."],
  ];

  const headings = [
    "Architecture Overview", "Architectural Drivers", "System Architecture", "Component Responsibilities",
    "System Data Flow", "Critical Runtime Flows", "Data Architecture", "Authentication and Authorization Architecture",
    "External Integrations", "API and Communication Architecture", "Asynchronous Processing", "Error and Failure Architecture",
    "Security Architecture", "Deployment Architecture", "Observability", "Scalability Considerations",
    "Architecture Decisions and Tradeoffs", "Architecture Risks and Open Decisions",
  ];
  const fixture = "# Architecture\n\n" + headings.map((heading, i) =>
    `### **${i + 1}) ${heading}**\n\n${heading === "System Data Flow" ? "```mermaid\\nflowchart LR\\nBrowser --> App --> DB\\n```".replace(/\\n/g, "\n") : heading === "Architecture Overview" ? "Next.js serves a small library. PostgreSQL owns concurrency and persistence. No external integrations." : heading === "External Integrations" ? "None required for this private library." : "Librarian checkout requests use one transaction; prevent overlapping loans."}`
  ).join("\n\n") + "\n\n### Key Inputs for Downstream Planning\n\n" + handoff.map(([label, value]) => `- **${label}:** ${value}`).join("\n");

  it("executes the Markdown transport without fabricated AI services or legacy library padding", async () => {
    const provider: AIProvider = { name: "synthetic", generate: () => Promise.resolve({ content: fixture }) };
    const output = await new ArchitectureAgent().execute(provider, {
      projectName: "Private Library", projectDescription: "Track checkout and returns without integrations.",
      analyzerOutput: { project_type: "web application", description: "Library", problem_statement: "Track loans", target_users: ["Librarians"], core_features: ["Loans"], similar_products: [], complexity: "low", tech_suggestions: ["Next.js", "PostgreSQL"], name_suggestions: [] },
      businessAnalysisOutput: { rawMarkdown: "Private library scope, no integrations.", vision: "", mission: "", problem_statement: "", value_proposition: "", business_goals: [], market_overview: { target_market: "", market_size: "", competitors: [], competitive_advantage: "" }, success_criteria: [], assumptions: [], risks: [] },
      prdOutput: { rawMarkdown: "FR-001: Prevent overlapping active loans.", title: "Library", overview: "", goals: [], user_stories: [], functional_requirements: [], non_functional_requirements: [], out_of_scope: [], assumptions: [], success_metrics: [] },
      scaleTarget: "small",
    });
    expect(output.rawMarkdown).toBe(fixture);
    expect(output.architecture_pattern).toBe("A single Next.js application and PostgreSQL");
    expect(output.frontend.libraries).toEqual([]);
    expect(output.backend.libraries).toEqual([]);
    expect(output.apis.external.join(" ")).toContain("None");
    expect(JSON.stringify(output.scalability)).not.toContain("AI provider");
  });

  it("accepts legitimate headings and technical punctuation; rejects no document because legacy list counts differ", async () => {
    const { validateArchitectureMarkdown, readArchitectureSections, readArchitectureHandoff } = await import("./architecture-markdown");
    expect(() => validateArchitectureMarkdown(fixture)).not.toThrow();
    expect(readArchitectureSections(fixture).get("Architecture Overview")).toContain("Next.js");
    const final = readArchitectureSections(fixture).get("Key Inputs for Downstream Planning") ?? "";
    expect(readArchitectureHandoff(final).get("External Integrations")).toContain("None");
  });

  it("requires genuine missing and empty sections and handoff labels, ignoring fake fenced headings", async () => {
    const { validateArchitectureMarkdown } = await import("./architecture-markdown");
    expect(() => validateArchitectureMarkdown(fixture.replace("### **13) Security Architecture**", "```example\n### **13) Security Architecture**\n```"))).toThrow("Security Architecture");
    expect(() => validateArchitectureMarkdown(fixture.replace("### **13) Security Architecture**\n\nLibrarian checkout requests use one transaction; prevent overlapping loans.", "### **13) Security Architecture**\n\nTODO"))).toThrow("Security Architecture");
    expect(() => validateArchitectureMarkdown(fixture.replace("- **Data Stores:** PostgreSQL holds copies and active loans.", ""))).toThrow("Data Stores");
  });

  it("accepts handoff values written as nested bullets or table rows", async () => {
    const { validateArchitectureMarkdown } = await import("./architecture-markdown");
    const variant = fixture.replace("- **Core Components:** Browser, Next.js application, PostgreSQL store", "- **Core Components:**\n  - Browser\n  - Next.js application\n  - PostgreSQL store").replace("- **Data Stores:** PostgreSQL holds copies and active loans.", "| Data Stores | PostgreSQL holds copies and active loans. |");
    expect(() => validateArchitectureMarkdown(variant)).not.toThrow();
  });
});
