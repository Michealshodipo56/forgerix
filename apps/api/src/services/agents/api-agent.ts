import type { AIProvider } from "../ai/types";
import type { ProjectContext } from "../pipeline/types";

export interface ApiInput {
  projectName: string;
  projectDescription: string;
  analyzerOutput: any;
  databaseOutput: any;
  backendOutput: any;
}

export interface ApiEndpoint {
  method: string;
  path: string;
  description: string;
  request_body?: string;
  response: string;
  auth_required: boolean;
  rate_limit: string;
}

export interface ApiOutput {
  base_url: string;
  version: string;
  endpoints: ApiEndpoint[];
  authentication: {
    type: string;
    header: string;
    token_format: string;
  };
  error_responses: {
    code: number;
    message: string;
    description: string;
  }[];
  rate_limiting: string;
  pagination_strategy: string;
}

export class ApiAgent {
  private generatePrompt(input: ApiInput): string {
    const database = input.databaseOutput || { tables: [] };
    const backend = input.backendOutput || { services: [] };

    return `You are the API DESIGN AGENT.

Design the REST API specification for: ${input.projectName}

Tables: ${database.tables?.map((t: any) => t.name).join(", ") || "None"}
Services: ${backend.services?.map((s: any) => s.name).join(", ") || "None"}

Return ONLY this JSON:
{
  "base_url": "",
  "version": "",
  "endpoints": [{ "method": "", "path": "", "description": "", "request_body": "", "response": "", "auth_required": true, "rate_limit": "" }],
  "authentication": { "type": "", "header": "", "token_format": "" },
  "error_responses": [{ "code": 400, "message": "", "description": "" }],
  "rate_limiting": "",
  "pagination_strategy": ""
}

Requirements:
- base_url: API base URL (e.g., "https://api.example.com")
- version: API version (e.g., "v1")
- endpoints: 15-25 REST endpoints
- Each endpoint needs method (GET/POST/PUT/DELETE), path, description
- authentication: describe auth mechanism
- error_responses: 5-8 common error codes (400, 401, 403, 404, 500, etc.)
- rate_limiting: describe rate limit strategy
- pagination_strategy: describe pagination approach`;
  }

  async execute(aiProvider: AIProvider, input: ApiInput, context?: ProjectContext): Promise<ApiOutput> {
    const prompt = this.generatePrompt(input);
    const response = await aiProvider.generate([
      { role: "system", content: "You are an API architect. Return only JSON." },
      { role: "user", content: prompt },
    ], { model: context?.aiModel, temperature: 0.7, maxTokens: 3000, responseFormat: "json" });

    const output = this.parseOutput(response.content);
    this.validateOutput(output);
    return output;
  }

  private parseOutput(content: string): ApiOutput {
    try {
      let jsonText = content.trim();
      const codeBlockMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (codeBlockMatch?.[1]) jsonText = codeBlockMatch[1];
      const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
      if (jsonMatch?.[0]) jsonText = jsonMatch[0];
      const parsed = JSON.parse(jsonText);

      return {
        base_url: parsed.base_url || "",
        version: parsed.version || "",
        endpoints: Array.isArray(parsed.endpoints) ? parsed.endpoints : [],
        authentication: parsed.authentication || { type: "", header: "", token_format: "" },
        error_responses: Array.isArray(parsed.error_responses) ? parsed.error_responses : [],
        rate_limiting: parsed.rate_limiting || "",
        pagination_strategy: parsed.pagination_strategy || "",
      };
    } catch (error) {
      throw new Error(`Failed to parse API output: ${error instanceof Error ? error.message : "Unknown error"}`);
    }
  }

  private validateOutput(output: ApiOutput): void {
    const errors: string[] = [];

    if (!output.base_url) errors.push("base_url cannot be empty");
    if (!output.version) errors.push("version cannot be empty");
    
    if (output.endpoints.length < 15 || output.endpoints.length > 25) {
      errors.push("endpoints must have 15-25 items");
    }

    output.endpoints.forEach((endpoint, i) => {
      if (!endpoint.method) errors.push(`endpoints[${i}].method cannot be empty`);
      if (!endpoint.path) errors.push(`endpoints[${i}].path cannot be empty`);
      if (!endpoint.description) errors.push(`endpoints[${i}].description cannot be empty`);
      if (!["GET", "POST", "PUT", "DELETE", "PATCH"].includes(endpoint.method.toUpperCase())) {
        errors.push(`endpoints[${i}].method must be GET, POST, PUT, DELETE, or PATCH`);
      }
    });

    if (!output.authentication.type) errors.push("authentication.type cannot be empty");
    if (!output.authentication.header) errors.push("authentication.header cannot be empty");
    if (!output.authentication.token_format) errors.push("authentication.token_format cannot be empty");

    if (output.error_responses.length < 5 || output.error_responses.length > 8) {
      errors.push("error_responses must have 5-8 items");
    }

    if (!output.rate_limiting) errors.push("rate_limiting cannot be empty");
    if (!output.pagination_strategy) errors.push("pagination_strategy cannot be empty");

    if (errors.length > 0) {
      throw new Error(`API output validation failed:\n${errors.join("\n")}`);
    }
  }

  getTokenEstimate(_input: ApiInput): { input: number; output: number } {
    return { input: 2000, output: 2000 };
  }
}

export const apiAgent = new ApiAgent();
