import type { AIProvider } from "../ai/types";
import type { ProjectContext } from "../pipeline/types";

import { ReviewDocumentAgent, type ReviewDocumentInput, type ReviewDocumentOutput } from "./review-document-agent";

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

export type SecurityOutput = ReviewDocumentOutput;

/** Existing entry point, now governed by the complete Security Review document rules. */
export class SecurityAgent {
  private readonly reviewer = new ReviewDocumentAgent("security");

  private toReviewInput(input: SecurityInput, context?: ProjectContext): ReviewDocumentInput {
    return {
      projectName: input.projectName,
      projectDescription: input.projectDescription,
      documents: {
        ...context?.documents,
        analyzer: input.analyzerOutput,
        prd: input.prdOutput,
        architecture: input.architectureOutput,
        database: input.databaseOutput,
        backend: input.backendOutput,
        api: input.apiOutput,
      },
    };
  }

  execute(provider: AIProvider, input: SecurityInput, context?: ProjectContext): Promise<SecurityOutput> {
    return this.reviewer.execute(provider, this.toReviewInput(input, context), context);
  }

  getTokenEstimate(input: SecurityInput): { input: number; output: number } {
    return this.reviewer.getTokenEstimate(this.toReviewInput(input));
  }
}

export const securityAgent = new SecurityAgent();
