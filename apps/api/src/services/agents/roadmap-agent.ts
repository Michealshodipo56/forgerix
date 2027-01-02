import type { AIProvider } from "../ai/types";
import type { ProjectContext } from "../pipeline/types";
import { reviewPlanEvidence } from "./planning-evidence";

export interface RoadmapInput {
  projectName: string;
  projectDescription: string;
  analyzerOutput: any;
  prdOutput: any;
  userStoriesOutput: any;
  architectureOutput: any;
  databaseOutput: any;
  backendOutput: any;
  frontendOutput: any;
  securityOutput?: any;
  scalabilityOutput?: any;
  testingOutput?: any;
  devopsOutput?: any;
}

export interface RoadmapPhase {
  phase_number: number;
  name: string;
  duration_weeks: number;
  description: string;
  deliverables: string[];
  dependencies: string[];
  risks: string[];
}

export interface RoadmapMilestone {
  name: string;
  description: string;
  completion_criteria: string[];
  estimated_effort: string;
}

export interface RoadmapOutput {
  project_timeline: {
    total_duration_weeks: number;
    phases: RoadmapPhase[];
  };
  implementation_strategy: string;
  technical_milestones: RoadmapMilestone[];
  team_requirements: {
    roles_needed: string[];
    team_size_recommendation: string;
    skill_requirements: string[];
  };
  success_metrics: string[];
  risk_mitigation: string[];
  deployment_strategy: string;
}

export class RoadmapAgent {
  private generatePrompt(input: RoadmapInput): string {
    const analyzer = input.analyzerOutput || {};
    const userStories = input.userStoriesOutput || { stories: [], sprints: [] };
    const architecture = input.architectureOutput || {};

    return `You are the PROJECT ROADMAP AGENT.

Create implementation roadmap for: ${input.projectName}

Project Type: ${analyzer.project_type || "Unknown"}
Complexity: ${analyzer.complexity || "Unknown"}
Total Stories: ${userStories.stories?.length || 0}
Architecture: ${architecture.architecture_pattern || "Unknown"}

UPSTREAM REVIEW AND DELIVERY PLANS:
${JSON.stringify(reviewPlanEvidence({ security: input.securityOutput, scalability: input.scalabilityOutput, testing: input.testingOutput, devops: input.devopsOutput }))}
Preserve their release blockers, measurement priorities, verification gates, cost controls, and paused automation. Do not claim planned checks were executed.

Return ONLY this JSON:
{
  "project_timeline": {
    "total_duration_weeks": 0,
    "phases": [{ "phase_number": 1, "name": "", "duration_weeks": 0, "description": "", "deliverables": [], "dependencies": [], "risks": [] }]
  },
  "implementation_strategy": "",
  "technical_milestones": [{ "name": "", "description": "", "completion_criteria": [], "estimated_effort": "" }],
  "team_requirements": {
    "roles_needed": [],
    "team_size_recommendation": "",
    "skill_requirements": []
  },
  "success_metrics": [],
  "risk_mitigation": [],
  "deployment_strategy": ""
}

REQUIREMENTS:
- project_timeline.phases: 4-6 phases
- Each phase: 2-8 weeks duration, 3-5 deliverables, 2-4 dependencies, 2-3 risks
- implementation_strategy: 2-3 sentences describing approach
- technical_milestones: 5-8 key milestones
- Each milestone: 3-4 completion criteria, effort estimate (hours/days/weeks)
- team_requirements.roles_needed: 3-6 roles
- team_requirements.skill_requirements: 4-6 skills
- success_metrics: 4-6 measurable success indicators
- risk_mitigation: 4-6 risk mitigation strategies
- deployment_strategy: 2-3 sentences describing deployment approach`;
  }

  async execute(aiProvider: AIProvider, input: RoadmapInput, context?: ProjectContext): Promise<RoadmapOutput> {
    const prompt = this.generatePrompt(input);
    const response = await aiProvider.generate([
      { role: "system", content: "You are a project manager and technical lead. Return only JSON." },
      { role: "user", content: prompt },
    ], { model: context?.aiModel, temperature: 0.7, maxTokens: 3000, responseFormat: "json" });

    const output = this.parseOutput(response.content);
    this.validateOutput(output);
    return output;
  }

  private parseOutput(content: string): RoadmapOutput {
    try {
      let jsonText = content.trim();
      const codeBlockMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (codeBlockMatch?.[1]) jsonText = codeBlockMatch[1];
      const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
      if (jsonMatch?.[0]) jsonText = jsonMatch[0];
      const parsed = JSON.parse(jsonText);

      return {
        project_timeline: {
          total_duration_weeks: parsed.project_timeline?.total_duration_weeks || 0,
          phases: Array.isArray(parsed.project_timeline?.phases) ? parsed.project_timeline.phases : [],
        },
        implementation_strategy: parsed.implementation_strategy || "",
        technical_milestones: Array.isArray(parsed.technical_milestones) ? parsed.technical_milestones : [],
        team_requirements: {
          roles_needed: Array.isArray(parsed.team_requirements?.roles_needed) ? parsed.team_requirements.roles_needed : [],
          team_size_recommendation: parsed.team_requirements?.team_size_recommendation || "",
          skill_requirements: Array.isArray(parsed.team_requirements?.skill_requirements) ? parsed.team_requirements.skill_requirements : [],
        },
        success_metrics: Array.isArray(parsed.success_metrics) ? parsed.success_metrics : [],
        risk_mitigation: Array.isArray(parsed.risk_mitigation) ? parsed.risk_mitigation : [],
        deployment_strategy: parsed.deployment_strategy || "",
      };
    } catch (error) {
      throw new Error(`Failed to parse Roadmap output: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  private validateOutput(output: RoadmapOutput): void {
    const errors: string[] = [];

    // Validate project timeline
    if (output.project_timeline.total_duration_weeks < 1) {
      errors.push("project_timeline.total_duration_weeks must be at least 1");
    }
    if (output.project_timeline.phases.length < 4 || output.project_timeline.phases.length > 6) {
      errors.push("project_timeline.phases must have 4-6 items");
    }

    // Validate each phase
    output.project_timeline.phases.forEach((phase, i) => {
      if (!phase.name) errors.push(`phases[${i}].name cannot be empty`);
      if (phase.duration_weeks < 2 || phase.duration_weeks > 8) {
        errors.push(`phases[${i}].duration_weeks must be 2-8 weeks`);
      }
      if (phase.deliverables.length < 3 || phase.deliverables.length > 5) {
        errors.push(`phases[${i}].deliverables must have 3-5 items`);
      }
      if (phase.dependencies.length < 2 || phase.dependencies.length > 4) {
        errors.push(`phases[${i}].dependencies must have 2-4 items`);
      }
      if (phase.risks.length < 2 || phase.risks.length > 3) {
        errors.push(`phases[${i}].risks must have 2-3 items`);
      }
    });

    // Validate implementation strategy
    if (!output.implementation_strategy) {
      errors.push("implementation_strategy cannot be empty");
    }

    // Validate technical milestones
    if (output.technical_milestones.length < 5 || output.technical_milestones.length > 8) {
      errors.push("technical_milestones must have 5-8 items");
    }

    output.technical_milestones.forEach((milestone, i) => {
      if (!milestone.name) errors.push(`technical_milestones[${i}].name cannot be empty`);
      if (milestone.completion_criteria.length < 3 || milestone.completion_criteria.length > 4) {
        errors.push(`technical_milestones[${i}].completion_criteria must have 3-4 items`);
      }
    });

    // Validate team requirements
    if (output.team_requirements.roles_needed.length < 3 || output.team_requirements.roles_needed.length > 6) {
      errors.push("team_requirements.roles_needed must have 3-6 items");
    }
    if (output.team_requirements.skill_requirements.length < 4 || output.team_requirements.skill_requirements.length > 6) {
      errors.push("team_requirements.skill_requirements must have 4-6 items");
    }

    // Validate success metrics
    if (output.success_metrics.length < 4 || output.success_metrics.length > 6) {
      errors.push("success_metrics must have 4-6 items");
    }

    // Validate risk mitigation
    if (output.risk_mitigation.length < 4 || output.risk_mitigation.length > 6) {
      errors.push("risk_mitigation must have 4-6 items");
    }

    if (!output.deployment_strategy) {
      errors.push("deployment_strategy cannot be empty");
    }

    if (errors.length > 0) {
      throw new Error(`Roadmap output validation failed:\n${errors.join("\n")}`);
    }
  }

  getTokenEstimate(_input: RoadmapInput): { input: number; output: number } {
    return { input: 2500, output: 2000 };
  }
}

export const roadmapAgent = new RoadmapAgent();
