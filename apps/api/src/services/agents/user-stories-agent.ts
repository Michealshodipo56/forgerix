import type { AIProvider } from "../ai/types";
import type { ProjectContext } from "../pipeline/types";

import type { AnalyzerOutput } from "./analyzer-agent";
import type { BusinessAnalysisOutput } from "./business-analysis-agent";
import type { PRDOutput } from "./prd-agent";

export interface UserStoriesInput {
  projectName: string;
  projectDescription: string;
  analyzerOutput: AnalyzerOutput;
  businessAnalysisOutput: BusinessAnalysisOutput;
  prdOutput: PRDOutput;
}

export interface UserPersona {
  name: string;
  role: string;
  goals: string[];
  pain_points: string[];
  tech_proficiency: string; // "low" | "medium" | "high"
}

export interface UserStory {
  id: string;
  title: string;
  story: string;
  persona: string;
  epic: string;
  priority: string; // "critical" | "high" | "medium" | "low"
  story_points: number;
  acceptance_criteria: string[];
}

export interface UserStoriesOutput {
  personas: UserPersona[];
  epics: {
    name: string;
    description: string;
    stories_count: number;
  }[];
  stories: UserStory[];
  sprint_suggestions: {
    sprint_number: number;
    story_ids: string[];
    total_points: number;
    focus: string;
  }[];
}

/**
 * User Stories Agent
 * Generates detailed user stories with personas and acceptance criteria
 */
export class UserStoriesAgent {
  /**
   * Generate the system prompt for the user stories agent
   */
  private generatePrompt(input: UserStoriesInput): string {
    const analyzer = input.analyzerOutput;
    const business = input.businessAnalysisOutput;
    const prd = input.prdOutput;

    return `You are the USER STORIES AGENT - a specialist in creating actionable user stories with personas and acceptance criteria.

Your task is to transform the PRD into detailed user stories that development teams can implement.

PROJECT CONTEXT:
Name: ${input.projectName}
Description: ${input.projectDescription}
Type: ${analyzer.project_type}
Complexity: ${analyzer.complexity}

TARGET USERS: ${analyzer.target_users.join(", ")}
CORE FEATURES: ${analyzer.core_features.join(", ")}

BUSINESS GOALS:
${business.business_goals.map((g, i) => `${i + 1}. ${g}`).join("\n")}

PRD USER STORIES:
${prd.user_stories.map((s, i) => `${i + 1}. ${s}`).join("\n")}

FUNCTIONAL REQUIREMENTS:
${prd.functional_requirements.map((r, i) => `${i + 1}. ${r}`).join("\n")}

INSTRUCTIONS:
Create comprehensive user stories with personas. Return ONLY valid JSON with the exact structure below.

REQUIRED OUTPUT STRUCTURE:
{
  "personas": [],
  "epics": [],
  "stories": [],
  "sprint_suggestions": []
}

FIELD DEFINITIONS:

1. personas (array of objects):
   - 3-5 user personas based on target users
   - Each persona MUST have:
     * name: Realistic first name (e.g., "Sarah", "David")
     * role: Job title or user type (e.g., "Product Manager", "End User")
     * goals: Array of 2-4 goals this persona wants to achieve
     * pain_points: Array of 2-4 specific frustrations they experience
     * tech_proficiency: MUST be exactly "low", "medium", or "high"
   - Example:
     {
       "name": "Sarah",
       "role": "Product Manager",
       "goals": ["Deliver projects on time", "Coordinate team efficiently"],
       "pain_points": ["Manual status updates", "Scattered project information"],
       "tech_proficiency": "high"
     }

2. epics (array of objects):
   - 4-7 epics grouping related user stories
   - Each epic MUST have:
     * name: Short epic name (2-4 words, e.g., "User Authentication")
     * description: 1 sentence explaining the epic
     * stories_count: Number of stories in this epic (minimum 1)
   - Epics should cover the full product scope
   - Examples: "User Authentication", "Project Management", "Document Generation"

3. stories (array of objects):
   - 12-20 detailed user stories
   - Each story MUST have:
     * id: Format "US-XXX" (e.g., "US-001", "US-002")
     * title: Short title (3-6 words, e.g., "Create New Project")
     * story: MUST follow exact format: "As a [persona role], I want [action] so that [benefit]"
     * persona: Name of persona from personas array (must match exactly)
     * epic: Name of epic from epics array (must match exactly)
     * priority: MUST be exactly "critical", "high", "medium", or "low"
     * story_points: Fibonacci number (1, 2, 3, 5, 8, 13) indicating complexity
     * acceptance_criteria: Array of 3-5 specific, testable acceptance criteria
   
   - Story distribution:
     * 20-30% critical priority (core MVP features)
     * 30-40% high priority (important features)
     * 30-40% medium priority (nice-to-have)
     * 10-20% low priority (future enhancements)
   
   - Acceptance criteria rules:
     * Must be testable and specific
     * Start with action verbs (e.g., "User can...", "System displays...")
     * Include success conditions
     * No vague terms like "works well", "fast", "easy"
   
   - Example story:
     {
       "id": "US-001",
       "title": "Create New Project",
       "story": "As a Product Manager, I want to create a new project with a name and description so that I can start organizing my work",
       "persona": "Sarah",
       "epic": "Project Management",
       "priority": "critical",
       "story_points": 3,
       "acceptance_criteria": [
         "User can enter project name (required field, max 100 characters)",
         "User can enter optional project description (max 500 characters)",
         "System validates inputs and displays error messages for invalid data",
         "Project appears immediately in user's project list after creation",
         "User is redirected to project dashboard after successful creation"
       ]
     }

4. sprint_suggestions (array of objects):
   - 3-5 sprint plans organizing stories into delivery cycles
   - Each sprint MUST have:
     * sprint_number: Sequential number (1, 2, 3, etc.)
     * story_ids: Array of story IDs (must match IDs in stories array)
     * total_points: Sum of story points for this sprint
     * focus: 1 sentence describing sprint theme
   
   - Sprint planning rules:
     * Sprint 1: Critical priority stories (MVP core)
     * Sprint 2-3: High priority stories
     * Sprint 4+: Medium/low priority stories
     * Target 15-25 points per sprint (adjust based on complexity)
     * Balance different epics within each sprint
   
   - Example sprint:
     {
       "sprint_number": 1,
       "story_ids": ["US-001", "US-002", "US-003", "US-008"],
       "total_points": 18,
       "focus": "Core authentication and project creation functionality"
     }

VALIDATION RULES:
✓ personas: 3-5 items, each with name, role, 2-4 goals, 2-4 pain_points, tech_proficiency
✓ tech_proficiency must be exactly "low", "medium", or "high"
✓ epics: 4-7 items, each with name, description, stories_count >= 1
✓ stories: 12-20 items
✓ story format: "As a [role], I want [action] so that [benefit]"
✓ story IDs: Sequential format "US-001", "US-002", etc.
✓ persona and epic references must match existing names exactly
✓ priority must be exactly "critical", "high", "medium", or "low"
✓ story_points must be Fibonacci: 1, 2, 3, 5, 8, or 13
✓ acceptance_criteria: 3-5 items per story, specific and testable
✓ sprint_suggestions: 3-5 sprints
✓ sprint story_ids must reference valid story IDs
✓ sprint total_points must equal sum of referenced story points
✓ All arrays must have at least 1 item
✓ No markdown formatting inside JSON strings
✓ Return ONLY the JSON object

Begin creating the user stories:`;
  }

  /**
   * Execute the user stories agent
   */
  async execute(
    aiProvider: AIProvider,
    input: UserStoriesInput,
    context?: ProjectContext
  ): Promise<UserStoriesOutput> {
    const prompt = this.generatePrompt(input);

    // Call AI provider
    const response = await aiProvider.generate(
      [
        {
          role: "system",
          content:
            "You are an expert agile product owner specializing in writing detailed user stories with personas and acceptance criteria. You create structured user stories in JSON format that development teams can implement.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      {
        model: context?.aiModel,
        temperature: 0.7,
        // 12–20 stories plus personas, epics and sprint assignments need room
        // for complete JSON without relying on a costly truncated retry.
        maxTokens: 8192,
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
  private parseOutput(content: string): UserStoriesOutput {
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
        personas: Array.isArray(parsed.personas) ? parsed.personas : [],
        epics: Array.isArray(parsed.epics) ? parsed.epics : [],
        stories: Array.isArray(parsed.stories) ? parsed.stories : [],
        sprint_suggestions: Array.isArray(parsed.sprint_suggestions)
          ? parsed.sprint_suggestions
          : [],
      };
    } catch (error) {
      throw new Error(
        `Failed to parse User Stories output: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  /**
   * Validate the output against rules
   */
  private validateOutput(output: UserStoriesOutput): void {
    const errors: string[] = [];

    // Validate personas count
    if (output.personas.length < 3 || output.personas.length > 5) {
      errors.push("personas must have 3-5 items");
    }

    // Validate each persona
    output.personas.forEach((persona, index) => {
      if (!persona.name || persona.name.trim().length === 0) {
        errors.push(`personas[${index}].name cannot be empty`);
      }
      if (!persona.role || persona.role.trim().length === 0) {
        errors.push(`personas[${index}].role cannot be empty`);
      }
      if (!Array.isArray(persona.goals) || persona.goals.length < 2 || persona.goals.length > 4) {
        errors.push(`personas[${index}].goals must have 2-4 items`);
      }
      if (
        !Array.isArray(persona.pain_points) ||
        persona.pain_points.length < 2 ||
        persona.pain_points.length > 4
      ) {
        errors.push(`personas[${index}].pain_points must have 2-4 items`);
      }
      if (!["low", "medium", "high"].includes(persona.tech_proficiency)) {
        errors.push(
          `personas[${index}].tech_proficiency must be exactly "low", "medium", or "high"`
        );
      }
    });

    // Validate epics count
    if (output.epics.length < 4 || output.epics.length > 7) {
      errors.push("epics must have 4-7 items");
    }

    // Validate each epic
    output.epics.forEach((epic, index) => {
      if (!epic.name || epic.name.trim().length === 0) {
        errors.push(`epics[${index}].name cannot be empty`);
      }
      if (!epic.description || epic.description.trim().length === 0) {
        errors.push(`epics[${index}].description cannot be empty`);
      }
      if (!epic.stories_count || epic.stories_count < 1) {
        errors.push(`epics[${index}].stories_count must be at least 1`);
      }
    });

    // Validate stories count
    if (output.stories.length < 12 || output.stories.length > 20) {
      errors.push("stories must have 12-20 items");
    }

    const personaNames = output.personas.map((p) => p.name);
    const epicNames = output.epics.map((e) => e.name);
    const storyIds = new Set<string>();
    const validPriorities = ["critical", "high", "medium", "low"];
    const validStoryPoints = [1, 2, 3, 5, 8, 13];

    // Validate each story
    output.stories.forEach((story, index) => {
      // Validate ID format
      if (!story.id || !/^US-\d{3}$/.test(story.id)) {
        errors.push(`stories[${index}].id must follow format "US-XXX" (e.g., "US-001")`);
      } else {
        // Check for duplicate IDs
        if (storyIds.has(story.id)) {
          errors.push(`stories[${index}].id "${story.id}" is duplicated`);
        }
        storyIds.add(story.id);
      }

      // Validate title
      if (!story.title || story.title.trim().length === 0) {
        errors.push(`stories[${index}].title cannot be empty`);
      }

      // Validate story format
      if (
        !story.story ||
        !story.story.toLowerCase().includes("as a") ||
        !story.story.toLowerCase().includes("i want") ||
        !story.story.toLowerCase().includes("so that")
      ) {
        errors.push(
          `stories[${index}].story must follow format: "As a [role], I want [action] so that [benefit]"`
        );
      }

      // Validate persona reference
      if (!story.persona || !personaNames.includes(story.persona)) {
        errors.push(
          `stories[${index}].persona "${story.persona}" must match a persona name from personas array`
        );
      }

      // Validate epic reference
      if (!story.epic || !epicNames.includes(story.epic)) {
        errors.push(
          `stories[${index}].epic "${story.epic}" must match an epic name from epics array`
        );
      }

      // Validate priority
      if (!story.priority || !validPriorities.includes(story.priority)) {
        errors.push(
          `stories[${index}].priority must be exactly "critical", "high", "medium", or "low"`
        );
      }

      // Validate story points
      if (!story.story_points || !validStoryPoints.includes(story.story_points)) {
        errors.push(
          `stories[${index}].story_points must be a Fibonacci number: 1, 2, 3, 5, 8, or 13`
        );
      }

      // Validate acceptance criteria
      if (
        !Array.isArray(story.acceptance_criteria) ||
        story.acceptance_criteria.length < 3 ||
        story.acceptance_criteria.length > 5
      ) {
        errors.push(`stories[${index}].acceptance_criteria must have 3-5 items`);
      }

      // Check for vague acceptance criteria
      const vagueTerm = /\b(works well|fast|easy|good|better|simple|nice)\b/i;
      story.acceptance_criteria?.forEach((criteria, criteriaIndex) => {
        if (vagueTerm.test(criteria)) {
          errors.push(
            `stories[${index}].acceptance_criteria[${criteriaIndex}] contains vague terms - must be specific and testable`
          );
        }
      });
    });

    // Validate sprint suggestions count
    if (output.sprint_suggestions.length < 3 || output.sprint_suggestions.length > 5) {
      errors.push("sprint_suggestions must have 3-5 items");
    }

    // Validate each sprint
    output.sprint_suggestions.forEach((sprint, index) => {
      if (!sprint.sprint_number || sprint.sprint_number !== index + 1) {
        errors.push(`sprint_suggestions[${index}].sprint_number must be ${index + 1}`);
      }

      if (!Array.isArray(sprint.story_ids) || sprint.story_ids.length === 0) {
        errors.push(`sprint_suggestions[${index}].story_ids must have at least 1 item`);
      }

      // Validate story IDs exist
      sprint.story_ids?.forEach((id) => {
        if (!storyIds.has(id)) {
          errors.push(`sprint_suggestions[${index}] references invalid story ID "${id}"`);
        }
      });

      // Validate total points
      if (!sprint.total_points || sprint.total_points < 1) {
        errors.push(`sprint_suggestions[${index}].total_points must be at least 1`);
      }

      // Validate focus
      if (!sprint.focus || sprint.focus.trim().length === 0) {
        errors.push(`sprint_suggestions[${index}].focus cannot be empty`);
      }
    });

    // Validate arrays not empty
    if (output.personas.length === 0) {
      errors.push("personas must have at least 1 item");
    }
    if (output.epics.length === 0) {
      errors.push("epics must have at least 1 item");
    }
    if (output.stories.length === 0) {
      errors.push("stories must have at least 1 item");
    }
    if (output.sprint_suggestions.length === 0) {
      errors.push("sprint_suggestions must have at least 1 item");
    }

    if (errors.length > 0) {
      throw new Error(`User Stories output validation failed:\n${errors.join("\n")}`);
    }
  }

  /**
   * Get the token estimate for this agent
   */
  getTokenEstimate(input: UserStoriesInput): { input: number; output: number } {
    // Rough estimates
    const inputLength =
      input.projectName.length +
      input.projectDescription.length +
      JSON.stringify(input.analyzerOutput).length +
      JSON.stringify(input.businessAnalysisOutput).length +
      JSON.stringify(input.prdOutput).length;
    const inputTokens = Math.ceil(inputLength / 4) + 800; // base prompt overhead (larger prompt)
    const outputTokens = 2500; // User stories are more detailed with personas and acceptance criteria

    return {
      input: inputTokens,
      output: outputTokens,
    };
  }
}

export const userStoriesAgent = new UserStoriesAgent();
