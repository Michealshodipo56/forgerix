import type { AIProvider } from "../ai/types";
import type { ProjectContext } from "../pipeline/types";
import type { AnalyzerOutput } from "./analyzer-agent";
import type { PRDOutput } from "./prd-agent";
import type { UserStoriesOutput } from "./user-stories-agent";
import type { ArchitectureOutput } from "./architecture-agent";
import type { BackendOutput } from "./backend-agent";

export interface FrontendInput {
  projectName: string;
  projectDescription: string;
  analyzerOutput: AnalyzerOutput;
  prdOutput: PRDOutput;
  userStoriesOutput: UserStoriesOutput;
  architectureOutput: ArchitectureOutput;
  backendOutput?: BackendOutput;
}

export interface FrontendPage {
  name: string;
  route: string;
  components: string[];
  purpose: string;
}

export interface FrontendComponent {
  name: string;
  type: string;
  props: string[];
}

export interface FrontendOutput {
  folder_structure: string[];
  pages: FrontendPage[];
  components: FrontendComponent[];
  state_management: string[];
  routing_strategy: string;
  styling_approach: string;
  performance_optimizations: string[];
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
 * Frontend Agent
 * Generates frontend page structure, components, and UI architecture
 */
export class FrontendAgent {
  private generatePrompt(input: FrontendInput): string {
    const analyzer = input.analyzerOutput;
    const prd = input.prdOutput;
    const userStories = input.userStoriesOutput;
    const architecture = input.architectureOutput;
    const backend = input.backendOutput;

    const lines = [
      'You are the FRONTEND ARCHITECT AGENT.',
      '',
      'Your task is to design the frontend architecture for a software product.',
      '',
      'PROJECT CONTEXT:',
      'Name: ' + input.projectName,
      'Description: ' + input.projectDescription,
      'Project Type: ' + analyzer.project_type,
      'Complexity: ' + analyzer.complexity,
      'Framework: ' + architecture.frontend.framework,
      'Styling System: ' + architecture.frontend.styling,
      '',
      'USER CONTEXT:',
      'Target Users: ' + analyzer.target_users.join(', '),
      'Core Features: ' + analyzer.core_features.join(', '),
      'User Stories: ' + userStories.stories.length + ' stories across ' + userStories.epics.length + ' epics',
      '',
      'PRODUCT CONTEXT:',
      'Functional Requirements: ' + prd.functional_requirements.join('; '),
      'Performance Expectations: ' + prd.non_functional_requirements.join('; '),
      backend ? 'Backend Services: ' + backend.services.map((service) => service.name).join(', ') : 'Backend Services: not provided',
      '',
      'INSTRUCTIONS:',
      'Design a production-ready frontend architecture. Return ONLY valid JSON with the exact structure below. Do not include any explanatory text, markdown formatting, or code blocks - just the raw JSON object.',
      '',
      'REQUIRED OUTPUT STRUCTURE:',
      '{',
      '  "folder_structure": [],',
      '  "pages": [],',
      '  "components": [],',
      '  "state_management": [],',
      '  "routing_strategy": "",',
      '  "styling_approach": "",',
      '  "performance_optimizations": []',
      '}',
      '',
      'FIELD DEFINITIONS:',
      '',
      '1. folder_structure (array of strings):',
      '   - 4-8 folder paths that define the frontend project structure',
      '   - Include app, components, features, hooks, and shared areas where relevant',
      '',
      '2. pages (array of objects):',
      '   - 6-12 pages or route-level screens',
      '   - Each page MUST have:',
      '     * name: human readable page name',
      '     * route: route path beginning with /',
      '     * components: 2-5 components rendered on the page',
      '     * purpose: 1 sentence describing what the screen does',
      '',
      '3. components (array of objects):',
      '   - 8-15 reusable UI components',
      '   - Each component MUST have:',
      '     * name: component name',
      '     * type: shared, layout, form, data-display, feedback, or navigation',
      '     * props: key props or inputs as strings',
      '',
      '4. state_management (array of strings):',
      '   - 4-6 state management patterns or stores',
      '   - Include local, server, and global state handling',
      '',
      '5. routing_strategy (string):',
      '   - 2-3 sentences describing the routing approach, route guards, and navigation flow',
      '',
      '6. styling_approach (string):',
      '   - 2-3 sentences describing the styling system, design tokens, and responsive behavior',
      '',
      '7. performance_optimizations (array of strings):',
      '   - 4-6 optimization techniques for bundle size, rendering, and perceived performance',
      '',
      'VALIDATION RULES:',
      '✓ folder_structure must have 4-8 items',
      '✓ pages must have 6-12 items',
      '✓ each page must have 2-5 components',
      '✓ components must have 8-15 items',
      '✓ state_management must have 4-6 items',
      '✓ routing_strategy and styling_approach cannot be empty',
      '✓ performance_optimizations must have 4-6 items',
      '✓ Return ONLY the JSON object',
      '',
      'Begin designing the frontend architecture:'
    ];

    return lines.join('\n');
  }

  async execute(
    aiProvider: AIProvider,
    input: FrontendInput,
    context?: ProjectContext
  ): Promise<FrontendOutput> {
    const prompt = this.generatePrompt(input);

    const response = await aiProvider.generate(
      [
        {
          role: 'system',
          content: 'You are a frontend architect. Return only JSON.',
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

  private parseOutput(content: string): FrontendOutput {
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
        folder_structure: normalizeStringArray(parsed.folder_structure),
        pages: Array.isArray(parsed.pages)
          ? parsed.pages.map((page: any) => ({
              name: typeof page?.name === 'string' ? page.name.trim() : '',
              route: typeof page?.route === 'string' ? page.route.trim() : '',
              components: normalizeStringArray(page?.components),
              purpose: typeof page?.purpose === 'string' ? page.purpose.trim() : '',
            }))
          : [],
        components: Array.isArray(parsed.components)
          ? parsed.components.map((component: any) => ({
              name: typeof component?.name === 'string' ? component.name.trim() : '',
              type: typeof component?.type === 'string' ? component.type.trim() : '',
              props: normalizeStringArray(component?.props),
            }))
          : [],
        state_management: normalizeStringArray(parsed.state_management),
        routing_strategy: typeof parsed.routing_strategy === 'string' ? parsed.routing_strategy.trim() : '',
        styling_approach: typeof parsed.styling_approach === 'string' ? parsed.styling_approach.trim() : '',
        performance_optimizations: normalizeStringArray(parsed.performance_optimizations),
      };
    } catch (error) {
      throw new Error(
        'Failed to parse Frontend output: ' +
          (error instanceof Error ? error.message : 'Unknown error')
      );
    }
  }

  private validateOutput(output: FrontendOutput): void {
    const errors: string[] = [];

    if (output.folder_structure.length < 4 || output.folder_structure.length > 8) {
      errors.push('folder_structure must have 4-8 items');
    }

    if (output.pages.length < 6 || output.pages.length > 12) {
      errors.push('pages must have 6-12 items');
    }

    output.pages.forEach((page, index) => {
      if (!page.name) {
        errors.push('pages[' + index + '].name cannot be empty');
      }
      if (!page.route || !page.route.startsWith('/')) {
        errors.push('pages[' + index + '].route must begin with /');
      }
      if (!page.purpose) {
        errors.push('pages[' + index + '].purpose cannot be empty');
      }
      if (page.components.length < 2 || page.components.length > 5) {
        errors.push('pages[' + index + '].components must have 2-5 items');
      }
    });

    if (output.components.length < 8 || output.components.length > 15) {
      errors.push('components must have 8-15 items');
    }

    output.components.forEach((component, index) => {
      if (!component.name) {
        errors.push('components[' + index + '].name cannot be empty');
      }
      if (!component.type) {
        errors.push('components[' + index + '].type cannot be empty');
      }
    });

    if (output.state_management.length < 4 || output.state_management.length > 6) {
      errors.push('state_management must have 4-6 items');
    }

    if (!output.routing_strategy) {
      errors.push('routing_strategy cannot be empty');
    }

    if (countSentences(output.routing_strategy) > 3) {
      errors.push('routing_strategy must be 2-3 sentences');
    }

    if (!output.styling_approach) {
      errors.push('styling_approach cannot be empty');
    }

    if (countSentences(output.styling_approach) > 3) {
      errors.push('styling_approach must be 2-3 sentences');
    }

    if (output.performance_optimizations.length < 4 || output.performance_optimizations.length > 6) {
      errors.push('performance_optimizations must have 4-6 items');
    }

    if (errors.length > 0) {
      throw new Error('Frontend output validation failed:\n' + errors.join('\n'));
    }
  }

  getTokenEstimate(input: FrontendInput): { input: number; output: number } {
    const inputLength =
      input.projectName.length +
      input.projectDescription.length +
      JSON.stringify(input.analyzerOutput).length +
      JSON.stringify(input.prdOutput).length +
      JSON.stringify(input.userStoriesOutput).length +
      JSON.stringify(input.architectureOutput).length +
      (input.backendOutput ? JSON.stringify(input.backendOutput).length : 0);

    return {
      input: Math.ceil(inputLength / 4) + 900,
      output: 1800,
    };
  }
}

export const frontendAgent = new FrontendAgent();
