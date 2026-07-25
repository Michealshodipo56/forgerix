import type { AIProvider } from "../ai/types";
import type { ProjectContext } from "../pipeline/types";

import { SECURITY_CRAFT_RULES, SHARED_JSON_SYSTEM_RULE } from "./shared-agent-rules";

export interface SecurityInput {
  projectName: string;
  projectDescription: string;
  analyzerOutput: any;
  prdOutput: any;
  architectureOutput: any;
  databaseOutput: any;
  backendOutput: any;
  apiOutput: any;
}

export interface SecurityThreat {
  threat: string;
  severity: string;
  likelihood: string;
  mitigation: string;
}

export interface SecurityOutput {
  authentication_security: {
    strategy: string;
    implementation_notes: string[];
    session_management: string;
    password_requirements: string;
  };
  authorization_security: {
    model: string;
    implementation: string[];
    role_definitions: string[];
  };
  data_security: {
    encryption_at_rest: string;
    encryption_in_transit: string;
    sensitive_data_handling: string[];
    data_retention: string;
  };
  api_security: {
    rate_limiting: string;
    input_validation: string[];
    csrf_protection: string;
    cors_policy: string;
  };
  infrastructure_security: {
    network_security: string[];
    secrets_management: string;
    logging_monitoring: string[];
    backup_strategy: string;
  };
  compliance: {
    standards: string[];
    requirements: string[];
    audit_trail: string;
  };
  threat_model: SecurityThreat[];
  security_checklist: string[];
}

export class SecurityAgent {
  private generatePrompt(input: SecurityInput): string {
    const analyzer = input.analyzerOutput || {};
    const architecture = input.architectureOutput || { auth: { strategy: "Unknown" } };
    const api = input.apiOutput || { authentication: { type: "Unknown" } };

    return `You are the SECURITY ARCHITECT AGENT.

${SECURITY_CRAFT_RULES}

Design comprehensive security architecture for: ${input.projectName}

Project Type: ${analyzer.project_type || "Unknown"}
Complexity: ${analyzer.complexity || "Unknown"}
Description: ${input.projectDescription}
Auth Strategy: ${architecture.auth?.strategy || "Unknown"}
API Auth: ${api.authentication?.type || "Unknown"}

Return ONLY this JSON:
{
  "authentication_security": {
    "strategy": "",
    "implementation_notes": [],
    "session_management": "",
    "password_requirements": ""
  },
  "authorization_security": {
    "model": "",
    "implementation": [],
    "role_definitions": []
  },
  "data_security": {
    "encryption_at_rest": "",
    "encryption_in_transit": "",
    "sensitive_data_handling": [],
    "data_retention": ""
  },
  "api_security": {
    "rate_limiting": "",
    "input_validation": [],
    "csrf_protection": "",
    "cors_policy": ""
  },
  "infrastructure_security": {
    "network_security": [],
    "secrets_management": "",
    "logging_monitoring": [],
    "backup_strategy": ""
  },
  "compliance": {
    "standards": [],
    "requirements": [],
    "audit_trail": ""
  },
  "threat_model": [{ "threat": "", "severity": "", "likelihood": "", "mitigation": "" }],
  "security_checklist": []
}

REQUIREMENTS:
- authentication_security.implementation_notes: 4-6 items
- authorization_security.implementation: 3-5 items
- authorization_security.role_definitions: 2-4 roles
- data_security.sensitive_data_handling: 4-6 items
- api_security.input_validation: 4-6 validation strategies
- infrastructure_security.network_security: 3-5 items
- infrastructure_security.logging_monitoring: 3-5 items
- compliance.standards: 2-4 standards (e.g., GDPR, SOC2)
- compliance.requirements: 4-6 specific requirements
- threat_model: 6-10 threats with severity (critical/high/medium/low)
- security_checklist: 10-15 actionable security checks`;
  }

  async execute(aiProvider: AIProvider, input: SecurityInput, context?: ProjectContext): Promise<SecurityOutput> {
    const prompt = this.generatePrompt(input);
    const response = await aiProvider.generate([
      { role: "system", content: `You are a security architect. ${SECURITY_CRAFT_RULES} ${SHARED_JSON_SYSTEM_RULE}` },
      { role: "user", content: prompt },
    ], { model: context?.aiModel, temperature: 0.7, maxTokens: 3000, responseFormat: "json" });

    const output = this.parseOutput(response.content);
    this.validateOutput(output);
    return output;
  }

  private parseOutput(content: string): SecurityOutput {
    try {
      let jsonText = content.trim();
      const codeBlockMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (codeBlockMatch?.[1]) jsonText = codeBlockMatch[1];
      const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
      if (jsonMatch?.[0]) jsonText = jsonMatch[0];
      const parsed = JSON.parse(jsonText);

      return {
        authentication_security: parsed.authentication_security || {},
        authorization_security: parsed.authorization_security || {},
        data_security: parsed.data_security || {},
        api_security: parsed.api_security || {},
        infrastructure_security: parsed.infrastructure_security || {},
        compliance: parsed.compliance || {},
        threat_model: Array.isArray(parsed.threat_model) ? parsed.threat_model : [],
        security_checklist: Array.isArray(parsed.security_checklist) ? parsed.security_checklist : [],
      };
    } catch (error) {
      throw new Error(`Failed to parse Security output: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  private validateOutput(output: SecurityOutput): void {
    const errors: string[] = [];

    // Validate authentication security
    if (!output.authentication_security.strategy) {
      errors.push("authentication_security.strategy cannot be empty");
    }
    if (!Array.isArray(output.authentication_security.implementation_notes) ||
        output.authentication_security.implementation_notes.length < 4 ||
        output.authentication_security.implementation_notes.length > 6) {
      errors.push("authentication_security.implementation_notes must have 4-6 items");
    }

    // Validate authorization security
    if (!output.authorization_security.model) {
      errors.push("authorization_security.model cannot be empty");
    }
    if (!Array.isArray(output.authorization_security.implementation) ||
        output.authorization_security.implementation.length < 3 ||
        output.authorization_security.implementation.length > 5) {
      errors.push("authorization_security.implementation must have 3-5 items");
    }
    if (!Array.isArray(output.authorization_security.role_definitions) ||
        output.authorization_security.role_definitions.length < 2 ||
        output.authorization_security.role_definitions.length > 4) {
      errors.push("authorization_security.role_definitions must have 2-4 items");
    }

    // Validate data security
    if (!output.data_security.encryption_at_rest) {
      errors.push("data_security.encryption_at_rest cannot be empty");
    }
    if (!output.data_security.encryption_in_transit) {
      errors.push("data_security.encryption_in_transit cannot be empty");
    }
    if (!Array.isArray(output.data_security.sensitive_data_handling) ||
        output.data_security.sensitive_data_handling.length < 4 ||
        output.data_security.sensitive_data_handling.length > 6) {
      errors.push("data_security.sensitive_data_handling must have 4-6 items");
    }

    // Validate API security
    if (!output.api_security.rate_limiting) {
      errors.push("api_security.rate_limiting cannot be empty");
    }
    if (!Array.isArray(output.api_security.input_validation) ||
        output.api_security.input_validation.length < 4 ||
        output.api_security.input_validation.length > 6) {
      errors.push("api_security.input_validation must have 4-6 items");
    }

    // Validate infrastructure security
    if (!Array.isArray(output.infrastructure_security.network_security) ||
        output.infrastructure_security.network_security.length < 3 ||
        output.infrastructure_security.network_security.length > 5) {
      errors.push("infrastructure_security.network_security must have 3-5 items");
    }
    if (!Array.isArray(output.infrastructure_security.logging_monitoring) ||
        output.infrastructure_security.logging_monitoring.length < 3 ||
        output.infrastructure_security.logging_monitoring.length > 5) {
      errors.push("infrastructure_security.logging_monitoring must have 3-5 items");
    }

    // Validate compliance
    if (!Array.isArray(output.compliance.standards) ||
        output.compliance.standards.length < 2 ||
        output.compliance.standards.length > 4) {
      errors.push("compliance.standards must have 2-4 items");
    }
    if (!Array.isArray(output.compliance.requirements) ||
        output.compliance.requirements.length < 4 ||
        output.compliance.requirements.length > 6) {
      errors.push("compliance.requirements must have 4-6 items");
    }

    // Validate threat model
    if (output.threat_model.length < 6 || output.threat_model.length > 10) {
      errors.push("threat_model must have 6-10 items");
    }
    
    const validSeverities = ["critical", "high", "medium", "low"];
    output.threat_model.forEach((threat, i) => {
      if (!threat.threat) errors.push(`threat_model[${i}].threat cannot be empty`);
      if (!threat.severity || !validSeverities.includes(threat.severity.toLowerCase())) {
        errors.push(`threat_model[${i}].severity must be critical, high, medium, or low`);
      }
      if (!threat.mitigation) errors.push(`threat_model[${i}].mitigation cannot be empty`);
    });

    // Validate security checklist
    if (output.security_checklist.length < 10 || output.security_checklist.length > 15) {
      errors.push("security_checklist must have 10-15 items");
    }

    if (errors.length > 0) {
      throw new Error(`Security output validation failed:\n${errors.join("\n")}`);
    }
  }

  getTokenEstimate(_input: SecurityInput): { input: number; output: number } {
    return { input: 2500, output: 2000 };
  }
}

export const securityAgent = new SecurityAgent();
