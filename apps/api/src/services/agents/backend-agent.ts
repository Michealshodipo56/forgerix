import type { AIProvider } from "../ai/types";
import type { ProjectContext } from "../pipeline/types";
import type { AnalyzerOutput } from "./analyzer-agent";
import type { PRDOutput } from "./prd-agent";
import type { ArchitectureOutput } from "./architecture-agent";
import type { DatabaseOutput } from "./database-agent";
import type { UserStoriesOutput } from "./user-stories-agent";

export interface BackendInput {
  projectName: string;
  projectDescription: string;
  analyzerOutput: AnalyzerOutput;
  prdOutput: PRDOutput;
  architectureOutput: ArchitectureOutput;
  databaseOutput: DatabaseOutput;
  userStoriesOutput: UserStoriesOutput;
}

export interface BackendService {
  name: string;
  responsibility: string;
  endpoints: string[];
  dependencies: string[];
}

export interface BackendOutput {
  services: BackendService[];
  api_layers: string[];
  middleware: string[];
  background_jobs: string[];
  error_handling: string[];
  validation_strategy: string;
  authentication_flow: string;
  business_logic_notes: string[];
}

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function countSentences(text: string): number {
  return text
    .split(/[.!?]+/)
    .map((sentence) => sentence.trim())
    .filter((sentence) => sentence.length > 0).length;
}

/**
 * Backend Agent
 * Generates backend service boundaries, APIs, and implementation notes
 */
export class BackendAgent {
  /**
   * Generate the system prompt for the backend agent
   */
  private generatePrompt(input: BackendInput): string {
    const analyzer = input.analyzerOutput;
    const prd = input.prdOutput;
    const architecture = input.architectureOutput;
    const database = input.databaseOutput;
    const userStories = input.userStoriesOutput;

    const lines = [
      'You are the BACKEND ARCHITECT AGENT.',
      '',
      'Your task is to design the backend architecture for a software product.',
      '',
      'PROJECT CONTEXT:',
      'Name: ' + input.projectName,
      'Description: ' + input.projectDescription,
      'Project Type: ' + analyzer.project_type,
      'Complexity: ' + analyzer.complexity,
      'Primary Runtime: ' + architecture.backend.runtime,
      'Backend Framework: ' + architecture.backend.framework,
      'Primary Database: ' + database.database_type,
      '',
      'USER CONTEXT:',
      'Target Users: ' + analyzer.target_users.join(', '),
      'Core Features: ' + analyzer.core_features.join(', '),
      'User Stories: ' + userStories.stories.length + ' stories across ' + userStories.epics.length + ' epics',
      '',
      'FUNCTIONAL REQUIREMENTS:',
      prd.functional_requirements.map((requirement, index) => (index + 1) + '. ' + requirement).join('\n'),
      '',
      'NON-FUNCTIONAL REQUIREMENTS:',
      prd.non_functional_requirements.map((requirement, index) => (index + 1) + '. ' + requirement).join('\n'),
      '',
      'DATABASE CONTEXT:',
      'Tables: ' + database.tables.map((table) => table.name).join(', '),
      'Relationships: ' + database.relationships.join('; '),
      '',
      'ARCHITECTURE CONTEXT:',
      'Authentication Strategy: ' + architecture.auth.strategy,
      'Internal APIs: ' + architecture.apis.internal.join(', '),
      '',
      'INSTRUCTIONS:',
      'Design a production-ready backend architecture. Return ONLY valid JSON with the exact structure below. Do not include any explanatory text, markdown formatting, or code blocks - just the raw JSON object.',
      '',
      'REQUIRED OUTPUT STRUCTURE:',
      '{',
      '  "services": [],',
      '  "api_layers": [],',
      '  "middleware": [],',
      '  "background_jobs": [],',
      '  "error_handling": [],',
      '  "validation_strategy": "",',
      '  "authentication_flow": "",',
      '  "business_logic_notes": []',
      '}',
      '',
      'FIELD DEFINITIONS:',
      '',
      '1. services (array of objects):',
      '   - 4-8 backend services or modules that map to clear business boundaries',
      '   - Each service MUST have:',
      '     * name: snake_case service name',
      '     * responsibility: 1 sentence describing the service purpose',
      '     * endpoints: 2-5 HTTP endpoints or handlers as strings',
      '     * dependencies: other services or shared modules this service relies on',
      '',
      '2. api_layers (array of strings):',
      '   - 3-5 layers describing the backend request flow',
      '   - Example: "Route handlers", "Application services", "Repositories"',
      '',
      '3. middleware (array of strings):',
      '   - 4-6 middleware concerns required by the backend',
      '   - Example: "Authentication middleware", "Request logging middleware"',
      '',
      '4. background_jobs (array of strings):',
      '   - 3-5 asynchronous jobs or workers',
      '   - Include names and responsibilities for any queued work',
      '',
      '5. error_handling (array of strings):',
      '   - 3-5 strategies for validation, recovery, and failure handling',
      '',
      '6. validation_strategy (string):',
      '   - 2-3 sentences describing the request validation approach and schema enforcement',
      '',
      '7. authentication_flow (string):',
      '   - 2-3 sentences describing how authentication is enforced across the backend',
      '',
      '8. business_logic_notes (array of strings):',
      '   - 4-6 implementation notes that cover domain rules, transactions, or async processing',
      '',
      'VALIDATION RULES:',
      '✓ services must have 4-8 items',
      '✓ each service must have 2-5 endpoints',
      '✓ api_layers must have 3-5 items',
      '✓ middleware must have 4-6 items',
      '✓ background_jobs must have 3-5 items',
      '✓ error_handling must have 3-5 items',
      '✓ validation_strategy and authentication_flow cannot be empty',
      '✓ business_logic_notes must have 4-6 items',
      '✓ Return ONLY the JSON object',
      '',
      'Begin designing the backend architecture:'
    ];

    return lines.join('\n');
  }

  /**
   * Execute the backend agent
   */
  async execute(
    aiProvider: AIProvider,
    input: BackendInput,
    context?: ProjectContext
  ): Promise<BackendOutput> {
    const prompt = this.generatePrompt(input);

    const response = await aiProvider.generate(
      [
        {
          role: 'system',
          content: 'You are a backend architect. Return only JSON.',
        },
        {
          role: 'user',
          content: prompt,
        },
      ],
      {
        model: context?.aiModel,
        temperature: 0.7,
        maxTokens: 2800,
        responseFormat: 'json',
      }
    );

    const output = this.parseOutput(response.content);
    this.validateOutput(output);
    return output;
  }

  /**
   * Parse the AI response into structured output
   */
  private parseOutput(content: string): BackendOutput {
    try {
      let jsonText = content.trim();
      const codeBlockMatch = jsonText.match(/\`\`\`(?:json)?\s*([\s\S]*?)\s*\`\`\`/);
      if (codeBlockMatch?.[1]) {
        jsonText = codeBlockMatch[1];
      }

      const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
      if (jsonMatch?.[0]) {
        jsonText = jsonMatch[0];
      }

      const parsed = JSON.parse(jsonText);

      return {
        services: Array.isArray(parsed.services)
          ? parsed.services.map((service: any) => ({
              name: typeof service?.name === 'string' ? service.name.trim() : '',
              responsibility: typeof service?.responsibility === 'string' ? service.responsibility.trim() : '',
              endpoints: normalizeStringArray(service?.endpoints),
              dependencies: normalizeStringArray(service?.dependencies),
            }))
          : [],
        api_layers: normalizeStringArray(parsed.api_layers),
        middleware: normalizeStringArray(parsed.middleware),
        background_jobs: normalizeStringArray(parsed.background_jobs),
        error_handling: normalizeStringArray(parsed.error_handling),
        validation_strategy: typeof parsed.validation_strategy === 'string' ? parsed.validation_strategy.trim() : '',
        authentication_flow: typeof parsed.authentication_flow === 'string' ? parsed.authentication_flow.trim() : '',
        business_logic_notes: normalizeStringArray(parsed.business_logic_notes),
      };
    } catch (error) {
      throw new Error(
        'Failed to parse Backend output: ' +
          (error instanceof Error ? error.message : 'Unknown error')
      );
    }
  }

  /**
   * Validate the output against rules
   */
  private validateOutput(output: BackendOutput): void {
    const errors: string[] = [];

    if (output.services.length < 4 || output.services.length > 8) {
      errors.push('services must have 4-8 items');
    }

    output.services.forEach((service, index) => {
      if (!/^[a-z][a-z0-9_]*$/.test(service.name)) {
        errors.push('services[' + index + '].name "' + service.name + '" must be snake_case');
      }
      if (!service.responsibility) {
        errors.push('services[' + index + '].responsibility cannot be empty');
      }
      if (service.endpoints.length < 2 || service.endpoints.length > 5) {
        errors.push('services[' + index + '].endpoints must have 2-5 items');
      }
      if (service.dependencies.length > 5) {
        errors.push('services[' + index + '].dependencies must have at most 5 items');
      }
    });

    if (output.api_layers.length < 3 || output.api_layers.length > 5) {
      errors.push('api_layers must have 3-5 items');
    }

    if (output.middleware.length < 4 || output.middleware.length > 6) {
      errors.push('middleware must have 4-6 items');
    }

    if (output.background_jobs.length < 3 || output.background_jobs.length > 5) {
      errors.push('background_jobs must have 3-5 items');
    }

    if (output.error_handling.length < 3 || output.error_handling.length > 5) {
      errors.push('error_handling must have 3-5 items');
    }

    if (!output.validation_strategy) {
      errors.push('validation_strategy cannot be empty');
    }

    if (countSentences(output.validation_strategy) > 3) {
      errors.push('validation_strategy must be 2-3 sentences');
    }

    if (!output.authentication_flow) {
      errors.push('authentication_flow cannot be empty');
    }

    if (countSentences(output.authentication_flow) > 3) {
      errors.push('authentication_flow must be 2-3 sentences');
    }

    if (output.business_logic_notes.length < 4 || output.business_logic_notes.length > 6) {
      errors.push('business_logic_notes must have 4-6 items');
    }

    if (errors.length > 0) {
      throw new Error('Backend output validation failed:\n' + errors.join('\n'));
    }
  }

  /**
   * Get the token estimate for this agent
   */
  getTokenEstimate(input: BackendInput): { input: number; output: number } {
    const inputLength =
      input.projectName.length +
      input.projectDescription.length +
      JSON.stringify(input.analyzerOutput).length +
      JSON.stringify(input.prdOutput).length +
      JSON.stringify(input.architectureOutput).length +
      JSON.stringify(input.databaseOutput).length +
      JSON.stringify(input.userStoriesOutput).length;

    return {
      input: Math.ceil(inputLength / 4) + 900,
      output: 1800,
    };
  }
}

export const backendAgent = new BackendAgent();
