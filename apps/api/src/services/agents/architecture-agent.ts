import type { AIProvider } from "../ai/types";
import type { ProjectContext } from "../pipeline/types";

import type { AnalyzerOutput } from "./analyzer-agent";
import type { BusinessAnalysisOutput } from "./business-analysis-agent";
import type { PRDOutput } from "./prd-agent";
import {
  ARCHITECTURE_CRAFT_RULES,
  SHARED_JSON_SYSTEM_RULE,
} from "./shared-agent-rules";
import type { UserStoriesOutput } from "./user-stories-agent";

export interface ArchitectureInput {
  projectName: string;
  projectDescription: string;
  analyzerOutput: AnalyzerOutput;
  businessAnalysisOutput: BusinessAnalysisOutput;
  prdOutput: PRDOutput;
  userStoriesOutput: UserStoriesOutput;
  scaleTarget?: string;
}

export interface ArchitectureOutput {
  architecture_pattern: string;
  decision_rationale: string;
  frontend: {
    framework: string;
    libraries: string[];
    state_management: string;
    styling: string;
  };
  backend: {
    runtime: string;
    framework: string;
    libraries: string[];
  };
  database: {
    primary: string;
    caching: string;
    search?: string;
  };
  auth: {
    strategy: string;
    implementation: string;
  };
  storage: {
    files: string;
    cdn?: string;
  };
  apis: {
    internal: string[];
    external: string[];
  };
  infrastructure: {
    hosting: string;
    ci_cd: string;
    monitoring: string;
    logging: string;
  };
  scalability: {
    bottlenecks: string[];
    mitigation_strategies: string[];
    scaling_approach: string;
  };
  security_considerations: string[];
}

/**
 * Architecture Agent
 * Generates system architecture and technology stack decisions
 */
export class ArchitectureAgent {
  /**
   * Generate the system prompt for the architecture agent
   */
  private generatePrompt(input: ArchitectureInput): string {
    const analyzer = input.analyzerOutput;
    const business = input.businessAnalysisOutput;
    const prd = input.prdOutput;
    const userStories = input.userStoriesOutput;

    return `You are the ARCHITECTURE AGENT - a senior system architect specializing in scalable, production-ready architectures.

Your task is to design a comprehensive system architecture based on the project requirements.

${ARCHITECTURE_CRAFT_RULES}

PROJECT CONTEXT:
Name: ${input.projectName}
Description: ${input.projectDescription}
Type: ${analyzer.project_type}
Complexity: ${analyzer.complexity}
Scale Target: ${input.scaleTarget || "Small to medium scale (< 10K users)"}

BUSINESS REQUIREMENTS:
${business.business_goals.map((g, i) => `${i + 1}. ${g}`).join("\n")}

SUCCESS CRITERIA:
${business.success_criteria.map((c, i) => `${i + 1}. ${c}`).join("\n")}

FUNCTIONAL REQUIREMENTS:
${prd.functional_requirements.map((r, i) => `${i + 1}. ${r}`).join("\n")}

NON-FUNCTIONAL REQUIREMENTS:
${prd.non_functional_requirements.map((r, i) => `${i + 1}. ${r}`).join("\n")}

TECHNOLOGY SUGGESTIONS FROM ANALYSIS:
${analyzer.tech_suggestions.join(", ")}

TOTAL USER STORIES: ${userStories.stories.length} stories across ${userStories.epics.length} epics

INSTRUCTIONS:
Design a production-ready system architecture. Return ONLY valid JSON with the exact structure below.

REQUIRED OUTPUT STRUCTURE:
{
  "architecture_pattern": "",
  "decision_rationale": "",
  "frontend": {
    "framework": "",
    "libraries": [],
    "state_management": "",
    "styling": ""
  },
  "backend": {
    "runtime": "",
    "framework": "",
    "libraries": []
  },
  "database": {
    "primary": "",
    "caching": "",
    "search": ""
  },
  "auth": {
    "strategy": "",
    "implementation": ""
  },
  "storage": {
    "files": "",
    "cdn": ""
  },
  "apis": {
    "internal": [],
    "external": []
  },
  "infrastructure": {
    "hosting": "",
    "ci_cd": "",
    "monitoring": "",
    "logging": ""
  },
  "scalability": {
    "bottlenecks": [],
    "mitigation_strategies": [],
    "scaling_approach": ""
  },
  "security_considerations": []
}

FIELD DEFINITIONS:

1. architecture_pattern (string):
   - The overall system pattern
   - Valid options: "Monolith", "Microservices", "Modular Monolith", "Serverless", "BFF (Backend for Frontend)", "Event-Driven"
   - Choose based on complexity and scale target
   - For simple/medium projects: Monolith or Modular Monolith
   - For complex/enterprise: Microservices or Event-Driven
   - Example: "Modular Monolith"

2. decision_rationale (string):
   - 2-3 sentences explaining the main architectural tradeoff
   - Must address: why this pattern over alternatives
   - Consider: complexity, team size, scalability needs, development speed
   - Example: "Modular Monolith chosen for faster initial development while maintaining clear boundaries. Easier deployment and debugging than microservices, with option to extract services later if needed."

3. frontend (object):
   - framework: Main frontend framework (e.g., "React", "Next.js", "Vue", "Svelte")
   - libraries: 4-6 key libraries (e.g., "React Query", "Zustand", "React Hook Form")
   - state_management: State solution (e.g., "Zustand", "Redux Toolkit", "Jotai", "React Context")
   - styling: Styling approach (e.g., "Tailwind CSS", "CSS Modules", "Styled Components")

4. backend (object):
   - runtime: Runtime environment (e.g., "Node.js 20", "Python 3.11", "Go 1.21")
   - framework: Backend framework (e.g., "Express", "Fastify", "NestJS", "FastAPI", "Gin")
   - libraries: 5-8 key libraries (e.g., "Drizzle ORM", "Zod", "BullMQ", "Passport.js")

5. database (object):
   - primary: Main database (e.g., "PostgreSQL 16", "MongoDB 7", "MySQL 8")
   - caching: Caching layer (e.g., "Redis 7", "Memcached", "In-memory")
   - search (optional): Search engine (e.g., "Elasticsearch", "Algolia", "Meilisearch")

6. auth (object):
   - strategy: Auth approach (e.g., "JWT + Refresh Tokens", "Session-based", "OAuth2 + Social")
   - implementation: Implementation details (e.g., "Passport.js + JWT strategy", "NextAuth.js", "Auth0")

7. storage (object):
   - files: File storage (e.g., "AWS S3", "Cloudflare R2", "Azure Blob", "Local filesystem")
   - cdn (optional): CDN provider (e.g., "CloudFront", "Cloudflare CDN", "Fastly")

8. apis (object):
   - internal: Array of 3-6 internal API modules/services (e.g., ["Authentication API", "Project Management API", "Document Generation API"])
   - external: Array of external APIs (e.g., ["OpenAI API", "Stripe API", "SendGrid API"])

9. infrastructure (object):
   - hosting: Hosting platform (e.g., "AWS EC2", "Vercel", "Railway", "Docker + VPS")
   - ci_cd: CI/CD tool (e.g., "GitHub Actions", "GitLab CI", "CircleCI")
   - monitoring: Monitoring solution (e.g., "Prometheus + Grafana", "Datadog", "New Relic")
   - logging: Logging solution (e.g., "Winston + CloudWatch", "Pino", "ELK Stack")

10. scalability (object):
    - bottlenecks: Array of 3-5 specific potential bottlenecks (e.g., "Database query performance on large datasets", "AI API rate limits")
    - mitigation_strategies: Array of 3-5 strategies matching bottlenecks (e.g., "Implement read replicas and query caching", "Queue system with retry logic")
    - scaling_approach: Overall strategy (e.g., "Horizontal scaling with load balancer", "Vertical scaling initially, horizontal later")

11. security_considerations (array of strings):
    - 5-8 specific security measures
    - Cover: authentication, authorization, data protection, API security, infrastructure security
    - Examples: "HTTPS everywhere with TLS 1.3", "SQL injection prevention via parameterized queries", "Rate limiting: 100 req/min per user"

VALIDATION RULES:
✓ architecture_pattern must be one of the valid options
✓ decision_rationale must be 2-3 sentences explaining tradeoffs
✓ All technology choices must be specific versions or names (no generic terms)
✓ frontend.libraries: 4-6 items
✓ backend.libraries: 5-8 items
✓ apis.internal: 3-6 items
✓ apis.external: must include any third-party services mentioned in requirements
✓ scalability.bottlenecks: 3-5 items, specific not generic
✓ scalability.mitigation_strategies: must match or exceed bottleneck count
✓ security_considerations: 5-8 items, specific and actionable
✓ Choose technologies that work well together (ecosystem compatibility)
✓ No markdown formatting inside JSON strings
✓ Return ONLY the JSON object

ARCHITECTURE PRINCIPLES TO FOLLOW:
- Keep It Simple (KISS) - don't over-engineer for ${analyzer.complexity} complexity
- Prioritize developer experience and maintainability
- Consider team expertise and available technologies
- Balance performance, cost, and development speed
- Plan for ${input.scaleTarget || "moderate"} scale from day one

Begin designing the system architecture:`;
  }

  /**
   * Execute the architecture agent
   */
  async execute(
    aiProvider: AIProvider,
    input: ArchitectureInput,
    context?: ProjectContext
  ): Promise<ArchitectureOutput> {
    const prompt = this.generatePrompt(input);

    // Call AI provider
    const response = await aiProvider.generate(
      [
        {
          role: "system",
          content: `You are a senior system architect with expertise in full-stack development, cloud infrastructure, and scalable system design. ${ARCHITECTURE_CRAFT_RULES} ${SHARED_JSON_SYSTEM_RULE}`,
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      {
        model: context?.aiModel,
        temperature: 0.7,
        maxTokens: 3000,
        responseFormat: "json",
      }
    );

    // Parse the response
    const output = this.parseOutput(response.content);

    // Validate the output
    this.validateOutput(output);

    return output;
  }

  /**
   * Parse the AI response into structured output
   */
  private parseOutput(content: string): ArchitectureOutput {
    try {
      // Try to extract JSON from response
      let jsonText = content.trim();

      // Remove markdown code blocks if present
      const codeBlockMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (codeBlockMatch && codeBlockMatch[1]) {
        jsonText = codeBlockMatch[1];
      }

      // Find JSON object
      const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
      if (jsonMatch && jsonMatch[0]) {
        jsonText = jsonMatch[0];
      }

      const parsed = JSON.parse(jsonText);

      // Ensure all required fields exist with defaults
      return {
        architecture_pattern: parsed.architecture_pattern || "",
        decision_rationale: parsed.decision_rationale || "",
        frontend: {
          framework: parsed.frontend?.framework || "",
          libraries: Array.isArray(parsed.frontend?.libraries) ? parsed.frontend.libraries : [],
          state_management: parsed.frontend?.state_management || "",
          styling: parsed.frontend?.styling || "",
        },
        backend: {
          runtime: parsed.backend?.runtime || "",
          framework: parsed.backend?.framework || "",
          libraries: Array.isArray(parsed.backend?.libraries) ? parsed.backend.libraries : [],
        },
        database: {
          primary: parsed.database?.primary || "",
          caching: parsed.database?.caching || "",
          search: parsed.database?.search,
        },
        auth: {
          strategy: parsed.auth?.strategy || "",
          implementation: parsed.auth?.implementation || "",
        },
        storage: {
          files: parsed.storage?.files || "",
          cdn: parsed.storage?.cdn,
        },
        apis: {
          internal: Array.isArray(parsed.apis?.internal) ? parsed.apis.internal : [],
          external: Array.isArray(parsed.apis?.external) ? parsed.apis.external : [],
        },
        infrastructure: {
          hosting: parsed.infrastructure?.hosting || "",
          ci_cd: parsed.infrastructure?.ci_cd || "",
          monitoring: parsed.infrastructure?.monitoring || "",
          logging: parsed.infrastructure?.logging || "",
        },
        scalability: {
          bottlenecks: Array.isArray(parsed.scalability?.bottlenecks)
            ? parsed.scalability.bottlenecks
            : [],
          mitigation_strategies: Array.isArray(parsed.scalability?.mitigation_strategies)
            ? parsed.scalability.mitigation_strategies
            : [],
          scaling_approach: parsed.scalability?.scaling_approach || "",
        },
        security_considerations: Array.isArray(parsed.security_considerations)
          ? parsed.security_considerations
          : [],
      };
    } catch (error) {
      throw new Error(
        `Failed to parse Architecture output: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  /**
   * Validate the output against rules
   */
  private validateOutput(output: ArchitectureOutput): void {
    const errors: string[] = [];

    const validPatterns = [
      "Monolith",
      "Microservices",
      "Modular Monolith",
      "Serverless",
      "BFF",
      "Event-Driven",
    ];

    // Validate architecture pattern
    if (
      !output.architecture_pattern ||
      !validPatterns.some((p) => output.architecture_pattern.includes(p))
    ) {
      errors.push(
        `architecture_pattern must be one of: ${validPatterns.join(", ")} (got: "${output.architecture_pattern}")`
      );
    }

    // Validate decision rationale
    const rationaleSentences = output.decision_rationale
      .split(/[.!?]+/)
      .filter((s) => s.trim().length > 0).length;
    if (rationaleSentences < 2 || rationaleSentences > 3) {
      errors.push("decision_rationale must be 2-3 sentences");
    }

    // Validate frontend
    if (!output.frontend.framework || output.frontend.framework.trim().length === 0) {
      errors.push("frontend.framework cannot be empty");
    }
    if (output.frontend.libraries.length < 4 || output.frontend.libraries.length > 6) {
      errors.push("frontend.libraries must have 4-6 items");
    }
    if (!output.frontend.state_management || output.frontend.state_management.trim().length === 0) {
      errors.push("frontend.state_management cannot be empty");
    }
    if (!output.frontend.styling || output.frontend.styling.trim().length === 0) {
      errors.push("frontend.styling cannot be empty");
    }

    // Validate backend
    if (!output.backend.runtime || output.backend.runtime.trim().length === 0) {
      errors.push("backend.runtime cannot be empty");
    }
    if (!output.backend.framework || output.backend.framework.trim().length === 0) {
      errors.push("backend.framework cannot be empty");
    }
    if (output.backend.libraries.length < 5 || output.backend.libraries.length > 8) {
      errors.push("backend.libraries must have 5-8 items");
    }

    // Validate database
    if (!output.database.primary || output.database.primary.trim().length === 0) {
      errors.push("database.primary cannot be empty");
    }
    if (!output.database.caching || output.database.caching.trim().length === 0) {
      errors.push("database.caching cannot be empty");
    }

    // Validate auth
    if (!output.auth.strategy || output.auth.strategy.trim().length === 0) {
      errors.push("auth.strategy cannot be empty");
    }
    if (!output.auth.implementation || output.auth.implementation.trim().length === 0) {
      errors.push("auth.implementation cannot be empty");
    }

    // Validate storage
    if (!output.storage.files || output.storage.files.trim().length === 0) {
      errors.push("storage.files cannot be empty");
    }

    // Validate APIs
    if (output.apis.internal.length < 3 || output.apis.internal.length > 6) {
      errors.push("apis.internal must have 3-6 items");
    }
    if (output.apis.external.length === 0) {
      errors.push("apis.external must have at least 1 item");
    }

    // Validate infrastructure
    if (!output.infrastructure.hosting || output.infrastructure.hosting.trim().length === 0) {
      errors.push("infrastructure.hosting cannot be empty");
    }
    if (!output.infrastructure.ci_cd || output.infrastructure.ci_cd.trim().length === 0) {
      errors.push("infrastructure.ci_cd cannot be empty");
    }
    if (!output.infrastructure.monitoring || output.infrastructure.monitoring.trim().length === 0) {
      errors.push("infrastructure.monitoring cannot be empty");
    }
    if (!output.infrastructure.logging || output.infrastructure.logging.trim().length === 0) {
      errors.push("infrastructure.logging cannot be empty");
    }

    // Validate scalability
    if (output.scalability.bottlenecks.length < 3 || output.scalability.bottlenecks.length > 5) {
      errors.push("scalability.bottlenecks must have 3-5 items");
    }
    if (
      output.scalability.mitigation_strategies.length < 3 ||
      output.scalability.mitigation_strategies.length > 5
    ) {
      errors.push("scalability.mitigation_strategies must have 3-5 items");
    }
    if (
      !output.scalability.scaling_approach ||
      output.scalability.scaling_approach.trim().length === 0
    ) {
      errors.push("scalability.scaling_approach cannot be empty");
    }

    // Validate security considerations
    if (
      output.security_considerations.length < 5 ||
      output.security_considerations.length > 8
    ) {
      errors.push("security_considerations must have 5-8 items");
    }

    // Check for vague/generic terms
    const vagueTerm = /\b(some|various|multiple|several|good|best)\b/i;
    [...output.frontend.libraries, ...output.backend.libraries].forEach((lib) => {
      if (vagueTerm.test(lib)) {
        errors.push(`Library "${lib}" contains vague terms - must be specific`);
      }
    });

    if (errors.length > 0) {
      throw new Error(`Architecture output validation failed:\n${errors.join("\n")}`);
    }
  }

  /**
   * Get the token estimate for this agent
   */
  getTokenEstimate(input: ArchitectureInput): { input: number; output: number } {
    // Rough estimates
    const inputLength =
      input.projectName.length +
      input.projectDescription.length +
      JSON.stringify(input.analyzerOutput).length +
      JSON.stringify(input.businessAnalysisOutput).length +
      JSON.stringify(input.prdOutput).length +
      JSON.stringify(input.userStoriesOutput).length;
    const inputTokens = Math.ceil(inputLength / 4) + 1000; // base prompt overhead
    const outputTokens = 1800; // Architecture is detailed with many sections

    return {
      input: inputTokens,
      output: outputTokens,
    };
  }
}

export const architectureAgent = new ArchitectureAgent();
