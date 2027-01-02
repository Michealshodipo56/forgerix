import type { AIProvider } from "../ai/types";
import type { ProjectContext } from "../pipeline/types";
import { canonicalEvidence } from "./planning-evidence";

export interface ValidationInput {
  projectName: string;
  projectDescription: string;
  analyzerOutput: any;
  businessAnalysisOutput: any;
  prdOutput: any;
  userStoriesOutput: any;
  architectureOutput: any;
  databaseOutput: any;
  backendOutput: any;
  frontendOutput: any;
  apiOutput: any;
  securityOutput: any;
  roadmapOutput: any;
  scalabilityOutput?: any;
  testingOutput?: any;
  devopsOutput?: any;
}

export interface ValidationIssue {
  type: string;
  severity: string;
  description: string;
  recommendation: string;
  affected_documents: string[];
}

export interface ConsistencyCheck {
  check_name: string;
  status: string;
  details: string;
  documents_involved: string[];
}

export interface ValidationOutput {
  overall_consistency_score: number;
  validation_summary: string;
  consistency_checks: ConsistencyCheck[];
  validation_issues: ValidationIssue[];
  completeness_analysis: {
    missing_elements: string[];
    coverage_percentage: number;
    recommendations: string[];
  };
  quality_assessment: {
    documentation_quality: string;
    technical_feasibility: string;
    implementation_readiness: string;
  };
  final_recommendations: string[];
}

export class ValidationAgent {
  private generatePrompt(input: ValidationInput): string {
    return `You are the VALIDATION AGENT - responsible for cross-document consistency validation.

Validate generated documentation for: ${input.projectName}

DOCUMENTS TO VALIDATE:
- Analyzer: Project analysis
- Business Analysis: Vision, mission, goals
- PRD: Requirements and features
- User Stories: ${input.userStoriesOutput?.stories?.length || 0} stories
- Architecture: ${input.architectureOutput?.architecture_pattern || "Unknown"} pattern
- Database: ${input.databaseOutput?.tables?.length || 0} tables
- Backend: ${input.backendOutput?.services?.length || 0} services
- Frontend: ${input.frontendOutput?.pages?.length || 0} pages
- API: ${input.apiOutput?.endpoints?.length || 0} endpoints
- Security: Threat model and controls
- Roadmap: Implementation plan

ACTUAL DOCUMENT CONTENTS (missing inputs are unavailable, not evidence of a product defect):
${JSON.stringify(Object.fromEntries(Object.entries(input).map(([key, value]) => [key, canonicalEvidence(value)])))}

Check the Security Review, Scalability Analysis, Testing Strategy, and DevOps Pipeline when supplied.
Verify that their findings, test cases, release gates, and operational decisions agree with the PRD and architecture.
Do not claim tests or deployments were executed merely because a strategy describes them.

Return ONLY this JSON:
{
  "overall_consistency_score": 0,
  "validation_summary": "",
  "consistency_checks": [{ "check_name": "", "status": "", "details": "", "documents_involved": [] }],
  "validation_issues": [{ "type": "", "severity": "", "description": "", "recommendation": "", "affected_documents": [] }],
  "completeness_analysis": {
    "missing_elements": [],
    "coverage_percentage": 0,
    "recommendations": []
  },
  "quality_assessment": {
    "documentation_quality": "",
    "technical_feasibility": "",
    "implementation_readiness": ""
  },
  "final_recommendations": []
}

VALIDATION REQUIREMENTS:
- overall_consistency_score: 0-100 (higher = more consistent)
- validation_summary: 2-3 sentences overall assessment
- consistency_checks: 8-12 cross-document consistency checks
- Each check: status ("pass", "warning", "fail"), details, involved documents
- validation_issues: 0-8 issues found (fewer = better quality)
- Each issue: type, severity ("critical", "major", "minor"), description, recommendation
- completeness_analysis: coverage percentage (0-100), missing elements, recommendations
- quality_assessment: qualitative ratings for quality, feasibility, readiness
- final_recommendations: 4-6 actionable next steps

CONSISTENCY CHECKS TO PERFORM:
1. PRD features coverage in user stories
2. User story personas match target users
3. Database tables align with API endpoints
4. Frontend pages match user story epics
5. Security measures cover API endpoints
6. Roadmap phases include all major features
7. Architecture supports database design
8. Backend services match API structure
9. Technology stack consistency
10. Success metrics alignment across documents`;
  }

  async execute(aiProvider: AIProvider, input: ValidationInput, context?: ProjectContext): Promise<ValidationOutput> {
    const prompt = this.generatePrompt(input);
    const response = await aiProvider.generate([
      { role: "system", content: "You are a technical documentation validator and consistency checker. Return only JSON." },
      { role: "user", content: prompt },
    ], { model: context?.aiModel, temperature: 0.3, maxTokens: 3500, responseFormat: "json" });

    const output = this.parseOutput(response.content);
    this.validateOutput(output);
    return output;
  }

  private parseOutput(content: string): ValidationOutput {
    try {
      let jsonText = content.trim();
      const codeBlockMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (codeBlockMatch?.[1]) jsonText = codeBlockMatch[1];
      const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
      if (jsonMatch?.[0]) jsonText = jsonMatch[0];
      const parsed = JSON.parse(jsonText);

      return {
        overall_consistency_score: parsed.overall_consistency_score || 0,
        validation_summary: parsed.validation_summary || "",
        consistency_checks: Array.isArray(parsed.consistency_checks) ? parsed.consistency_checks : [],
        validation_issues: Array.isArray(parsed.validation_issues) ? parsed.validation_issues : [],
        completeness_analysis: {
          missing_elements: Array.isArray(parsed.completeness_analysis?.missing_elements) ? parsed.completeness_analysis.missing_elements : [],
          coverage_percentage: parsed.completeness_analysis?.coverage_percentage || 0,
          recommendations: Array.isArray(parsed.completeness_analysis?.recommendations) ? parsed.completeness_analysis.recommendations : [],
        },
        quality_assessment: {
          documentation_quality: parsed.quality_assessment?.documentation_quality || "",
          technical_feasibility: parsed.quality_assessment?.technical_feasibility || "",
          implementation_readiness: parsed.quality_assessment?.implementation_readiness || "",
        },
        final_recommendations: Array.isArray(parsed.final_recommendations) ? parsed.final_recommendations : [],
      };
    } catch (error) {
      throw new Error(`Failed to parse Validation output: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  private validateOutput(output: ValidationOutput): void {
    const errors: string[] = [];

    // Validate consistency score
    if (output.overall_consistency_score < 0 || output.overall_consistency_score > 100) {
      errors.push("overall_consistency_score must be 0-100");
    }

    if (!output.validation_summary) {
      errors.push("validation_summary cannot be empty");
    }

    // Validate consistency checks
    if (output.consistency_checks.length < 8 || output.consistency_checks.length > 12) {
      errors.push("consistency_checks must have 8-12 items");
    }

    const validStatuses = ["pass", "warning", "fail"];
    output.consistency_checks.forEach((check, i) => {
      if (!check.check_name) errors.push(`consistency_checks[${i}].check_name cannot be empty`);
      if (!validStatuses.includes(check.status)) {
        errors.push(`consistency_checks[${i}].status must be "pass", "warning", or "fail"`);
      }
      if (!check.details) errors.push(`consistency_checks[${i}].details cannot be empty`);
      if (!Array.isArray(check.documents_involved) || check.documents_involved.length === 0) {
        errors.push(`consistency_checks[${i}].documents_involved must have at least 1 item`);
      }
    });

    // Validate issues (0-8 is acceptable)
    if (output.validation_issues.length > 8) {
      errors.push("validation_issues must have 0-8 items");
    }

    const validSeverities = ["critical", "major", "minor"];
    output.validation_issues.forEach((issue, i) => {
      if (!issue.type) errors.push(`validation_issues[${i}].type cannot be empty`);
      if (!validSeverities.includes(issue.severity)) {
        errors.push(`validation_issues[${i}].severity must be "critical", "major", or "minor"`);
      }
      if (!issue.description) errors.push(`validation_issues[${i}].description cannot be empty`);
      if (!issue.recommendation) errors.push(`validation_issues[${i}].recommendation cannot be empty`);
    });

    // Validate completeness analysis
    if (output.completeness_analysis.coverage_percentage < 0 || output.completeness_analysis.coverage_percentage > 100) {
      errors.push("completeness_analysis.coverage_percentage must be 0-100");
    }

    // Validate quality assessment
    if (!output.quality_assessment.documentation_quality) {
      errors.push("quality_assessment.documentation_quality cannot be empty");
    }
    if (!output.quality_assessment.technical_feasibility) {
      errors.push("quality_assessment.technical_feasibility cannot be empty");
    }
    if (!output.quality_assessment.implementation_readiness) {
      errors.push("quality_assessment.implementation_readiness cannot be empty");
    }

    // Validate final recommendations
    if (output.final_recommendations.length < 4 || output.final_recommendations.length > 6) {
      errors.push("final_recommendations must have 4-6 items");
    }

    if (errors.length > 0) {
      throw new Error(`Validation output validation failed:\n${errors.join("\n")}`);
    }
  }

  getTokenEstimate(_input: ValidationInput): { input: number; output: number } {
    return { input: 3000, output: 2500 };
  }
}

export const validationAgent = new ValidationAgent();
