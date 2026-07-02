import { describe, it, expect, vi, beforeEach } from "vitest";
import { PromptGeneratorAgent } from "./prompt-generator-agent";
import type { AIProvider } from "../ai/types";

describe("PromptGeneratorAgent", () => {
  let agent: PromptGeneratorAgent;
  let mockAIProvider: AIProvider;

  beforeEach(() => {
    agent = new PromptGeneratorAgent();
    mockAIProvider = { name: "test-provider", generate: vi.fn() };
  });

  describe("execute", () => {
    it("should generate valid coding prompts", async () => {
      const mockResponse = {
        project_context_summary: "AI-powered documentation generator built with Next.js, Node.js, and PostgreSQL. Features include project analysis, document generation, and export capabilities.",
        coding_prompts: [
          {
            tool: "Cursor IDE",
            purpose: "Full-stack development with AI assistance",
            prompt: "I'm building an AI documentation generator with Next.js frontend and Node.js backend. Help me implement features with best practices for scalability and maintainability.",
            context_instructions: ["Always include TypeScript types", "Follow React hooks patterns", "Use Drizzle ORM for database", "Implement proper error handling"],
            best_practices: ["Component composition over inheritance", "Server-side validation", "Responsive design patterns", "API-first development"]
          },
          {
            tool: "Claude/ChatGPT",
            purpose: "Architecture decisions and code review",
            prompt: "Review my code for an AI documentation platform. Check for security issues, performance optimizations, and architectural improvements.",
            context_instructions: ["Mention tech stack", "Include security context", "Focus on scalability", "Consider AI integration patterns"],
            best_practices: ["Security-first mindset", "Performance monitoring", "Code organization", "Testing strategies"]
          },
          {
            tool: "GitHub Copilot",
            purpose: "Code completion and generation",
            prompt: "Generate TypeScript code for document generation API endpoints with validation and error handling.",
            context_instructions: ["Include type definitions", "Add input validation", "Handle edge cases", "Follow REST conventions"],
            best_practices: ["Descriptive variable names", "Consistent error responses", "Proper HTTP status codes", "Input sanitization"]
          },
          {
            tool: "VS Code Extensions",
            purpose: "Code quality and formatting",
            prompt: "Configure ESLint and Prettier for Next.js TypeScript project with strict rules for enterprise-grade code quality.",
            context_instructions: ["Enable TypeScript strict mode", "Add React hooks rules", "Configure import sorting", "Set up pre-commit hooks"],
            best_practices: ["Consistent code formatting", "Import organization", "Type safety", "Automated quality checks"]
          },
          {
            tool: "Terminal/CLI",
            purpose: "Development workflow automation",
            prompt: "Create scripts for database migrations, testing, and deployment for a full-stack TypeScript application.",
            context_instructions: ["Use package.json scripts", "Include environment validation", "Add error handling", "Support different environments"],
            best_practices: ["Script composability", "Environment separation", "Fail-fast approach", "Clear output messages"]
          },
          {
            tool: "Code Review",
            purpose: "Peer review and quality assurance",
            prompt: "Review this pull request for AI document generation feature. Check code quality, security, performance, and maintainability.",
            context_instructions: ["Review business logic", "Check error handling", "Validate security measures", "Assess test coverage"],
            best_practices: ["Constructive feedback", "Security awareness", "Performance implications", "Maintainability focus"]
          }
        ],
        general_instructions: [
          "Always include TypeScript types for better code safety",
          "Implement proper error handling and user feedback",
          "Follow React and Node.js best practices",
          "Write unit tests for critical functionality",
          "Use semantic commit messages"
        ],
        code_style_guidelines: [
          "Use camelCase for variables and functions",
          "Use PascalCase for components and classes", 
          "Prefer const over let, avoid var",
          "Use async/await over Promise chains"
        ],
        debugging_prompts: [
          "Help me debug this TypeScript error in my React component",
          "Why is my API endpoint returning 500 errors?",
          "How can I trace performance issues in my database queries?",
          "What's causing this memory leak in my Node.js application?"
        ],
        optimization_prompts: [
          "Optimize this React component for better performance",
          "Improve database query performance for large datasets",
          "Reduce bundle size for faster page loads",
          "Implement caching strategy for API responses"
        ]
      };

      vi.mocked(mockAIProvider.generate).mockResolvedValueOnce({
        content: JSON.stringify(mockResponse),
        usage: { promptTokens: 2500, completionTokens: 2500, totalTokens: 5000 },
      });

      const result = await agent.execute(mockAIProvider, {
        projectName: "Test",
        projectDescription: "Test",
        analyzerOutput: {},
        architectureOutput: {},
        databaseOutput: {},
        backendOutput: {},
        frontendOutput: {},
        apiOutput: {},
      });

      expect(result.coding_prompts).toHaveLength(6);
      expect(result.general_instructions).toHaveLength(5);
      expect(result.debugging_prompts).toHaveLength(4);
    });
  });

  describe("getTokenEstimate", () => {
    it("should estimate tokens", () => {
      const estimate = agent.getTokenEstimate({
        projectName: "Test",
        projectDescription: "Test",
        analyzerOutput: {},
        architectureOutput: {},
        databaseOutput: {},
        backendOutput: {},
        frontendOutput: {},
        apiOutput: {},
      });
      expect(estimate.input).toBe(2500);
      expect(estimate.output).toBe(2500);
    });
  });
});