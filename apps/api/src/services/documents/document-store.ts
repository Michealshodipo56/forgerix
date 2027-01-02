import { db } from "../../db";
import { and, eq, max, ne } from "drizzle-orm";
import { documents, generationJobs, projects } from "../../db/schema";
import type { AgentType } from "../pipeline/types";

export type DocumentTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

export interface CreateDocumentInput {
  projectId: string;
  jobId?: string;
  agentExecutionId?: string;
  documentType: string;
  title: string;
  content: string;
  metadata?: Record<string, any>;
  version?: number;
}

/**
 * Document Store
 * Manages storage and retrieval of generated documents
 */
export class DocumentStore {
  /**
   * Store a generated document
   */
  async storeDocument(input: CreateDocumentInput, transaction?: DocumentTransaction) {
    // Serialize versions per project. The old implementation inserted every
    // regenerated document as active v1, leaving multiple "current" copies.
    // Title distinguishes the three legacy analysis documents that share a type.
    const store = async (tx: DocumentTransaction) => {
      await tx.select({ id: projects.id }).from(projects)
        .where(eq(projects.id, input.projectId)).for("update");
      if (input.jobId) {
        const [job] = await tx.select({ status: generationJobs.status }).from(generationJobs)
          .where(and(eq(generationJobs.id, input.jobId), eq(generationJobs.projectId, input.projectId))).limit(1);
        if (job?.status !== "running") throw new Error("Generation is no longer running.");
      }
      const scope = and(
        eq(documents.projectId, input.projectId),
        eq(documents.documentType, input.documentType as typeof documents.documentType.enumValues[number]),
        eq(documents.title, input.title),
      );
      const [current] = await tx.select({ version: max(documents.version) }).from(documents).where(scope);
      const version = Math.max(input.version ?? 1, Number(current?.version ?? 0) + 1);
      await tx.update(documents).set({ isActive: false }).where(scope);
      const [document] = await tx.insert(documents).values({
        projectId: input.projectId,
        jobId: input.jobId,
        agentExecutionId: input.agentExecutionId,
        documentType: input.documentType as typeof documents.documentType.enumValues[number],
        title: input.title,
        content: input.content,
        metadata: input.metadata || {},
        version,
        isActive: true,
      }).returning();
      return document;
    };
    return transaction ? store(transaction) : db.transaction(store);
  }

  /**
   * Store agent output as document
   */
  async storeAgentOutput(
    projectId: string,
    agentType: AgentType,
    output: any,
    jobId?: string,
    agentExecutionId?: string,
    transaction?: DocumentTransaction
  ) {
    const documentType = this.getDocumentTypeForAgent(agentType);
    const title = this.getTitleForAgent(agentType);
    const content = this.formatContentForAgent(agentType, output);

    const input = {
      projectId,
      jobId,
      agentExecutionId,
      documentType,
      title,
      content,
      metadata: {
        agentType,
        generatedAt: new Date().toISOString(),
      },
    };
    return transaction ? this.storeDocument(input, transaction) : this.storeDocument(input);
  }

  /**
   * Get document type for agent
   */
  private getDocumentTypeForAgent(agentType: AgentType): string {
    const mapping: Record<AgentType, string> = {
      analyzer: "business_analysis",
      business_analysis: "business_analysis",
      prd: "prd",
      user_stories: "user_stories",
      architecture: "architecture",
      database: "database_schema",
      backend: "backend_spec",
      frontend: "frontend_spec",
      api: "api_spec",
      security: "security_spec",
      scalability: "scalability_analysis",
      testing: "testing_strategy",
      devops: "devops_pipeline",
      roadmap: "roadmap",
      prompt_generator: "cursor_prompt",
      validation: "business_analysis", // Store validation results in business analysis
    };

    return mapping[agentType] || "business_analysis";
  }

  /**
   * Get title for agent
   */
  private getTitleForAgent(agentType: AgentType): string {
    const titles: Record<AgentType, string> = {
      analyzer: "Project Analysis",
      business_analysis: "Business Analysis",
      prd: "Product Requirements Document",
      user_stories: "User Stories",
      architecture: "System Architecture",
      database: "Database Schema",
      backend: "Backend Architecture",
      frontend: "Frontend Architecture",
      api: "API Specification",
      security: "Security Review",
      scalability: "Scalability Analysis",
      testing: "Testing Strategy",
      devops: "DevOps Pipeline",
      roadmap: "Implementation Roadmap",
      prompt_generator: "AI Coding Prompts",
      validation: "Validation Report",
    };

    return titles[agentType] || "Generated Document";
  }

  /**
   * Format content for agent output
   */
  private formatContentForAgent(agentType: AgentType, output: any): string {
    if (typeof output === "string") return output;
    if (typeof output?.rawMarkdown === "string" && output.rawMarkdown.trim()) return output.rawMarkdown;
    if (agentType === "analyzer") {
      return this.formatAnalyzerOutput(output);
    }

    if (agentType === "business_analysis") {
      return this.formatBusinessAnalysisOutput(output);
    }

    if (agentType === "prd") {
      return this.formatPRDOutput(output);
    }

    if (agentType === "user_stories") {
      return this.formatUserStoriesOutput(output);
    }

    if (agentType === "architecture") {
      return this.formatArchitectureOutput(output);
    }

    if (agentType === "database") {
      return this.formatDatabaseOutput(output);
    }

    if (agentType === "backend") {
      return this.formatBackendOutput(output);
    }

    if (agentType === "frontend") {
      return this.formatFrontendOutput(output);
    }

    if (agentType === "api") {
      return this.formatApiOutput(output);
    }

    if (agentType === "security") {
      return this.formatSecurityOutput(output);
    }

    if (agentType === "roadmap") {
      return this.formatRoadmapOutput(output);
    }

    if (agentType === "prompt_generator") {
      return this.formatPromptGeneratorOutput(output);
    }

    if (agentType === "validation") {
      return this.formatValidationOutput(output);
    }

    // For other agents, store as formatted JSON for now
    return JSON.stringify(output, null, 2);
  }

  /**
   * Format analyzer output as markdown
   */
  private formatAnalyzerOutput(output: any): string {
    return `# Project Analysis

## Project Type
${output.project_type}

## Description
${output.description}

## Problem Statement
${output.problem_statement}

## Target Users
${output.target_users.map((user: string) => `- ${user}`).join("\n")}

## Core Features
${output.core_features.map((feature: string) => `- ${feature}`).join("\n")}

## Similar Products
${output.similar_products.map((product: string) => `- ${product}`).join("\n")}

## Complexity
${output.complexity}

## Technology Suggestions
${output.tech_suggestions.map((tech: string) => `- ${tech}`).join("\n")}

## Name Suggestions
${output.name_suggestions.map((name: string) => `- ${name}`).join("\n")}

---
*Generated by PromptForge Analyzer Agent*
`;
  }

  /**
   * Format business analysis output as markdown
   */
  private formatBusinessAnalysisOutput(output: any): string {
    if (typeof output === "string" && output.trim()) {
      return output.trim();
    }
    if (output && typeof output === "object" && typeof output.rawMarkdown === "string" && output.rawMarkdown.trim()) {
      return output.rawMarkdown.trim();
    }

    return `# Business Analysis

## Vision
${output.vision || ""}

## Mission
${output.mission || ""}

## Problem Statement
${output.problem_statement || ""}

## Value Proposition
${output.value_proposition || ""}

## Business Goals
${(output.business_goals || []).map((goal: string, i: number) => `${i + 1}. ${goal}`).join("\n")}

## Market Overview

### Target Market
${output.market_overview?.target_market || ""}

### Market Size
${output.market_overview?.market_size || ""}

### Competitors
${(output.market_overview?.competitors || []).map((comp: string) => `- ${comp}`).join("\n")}

### Competitive Advantage
${output.market_overview?.competitive_advantage || ""}

## Success Criteria
${(output.success_criteria || []).map((criteria: string, i: number) => `${i + 1}. ${criteria}`).join("\n")}

## Key Assumptions
${(output.assumptions || []).map((assumption: string, i: number) => `${i + 1}. ${assumption}`).join("\n")}

## Risks & Mitigation

${(output.risks || [])
  .map(
    (risk: any) => `### ${(risk.severity || "medium").toUpperCase()} Risk: ${risk.risk || ""}
**Mitigation:** ${risk.mitigation || ""}`
  )
  .join("\n\n")}

---
*Generated by PromptForge Business Analysis Agent*
`;
  }

  /**
   * Format PRD output as markdown
   */
  private formatPRDOutput(output: any): string {
    if (typeof output === "string" && output.trim()) {
      return output.trim();
    }
    if (output && typeof output === "object" && typeof output.rawMarkdown === "string" && output.rawMarkdown.trim()) {
      return output.rawMarkdown.trim();
    }

    return `# ${output.title}

## Overview
${output.overview}

## Goals
${output.goals.map((goal: string, i: number) => `${i + 1}. ${goal}`).join("\n")}

## User Stories

${output.user_stories.map((story: string, i: number) => `${i + 1}. ${story}`).join("\n\n")}

## Functional Requirements

${output.functional_requirements.map((req: string, i: number) => `${i + 1}. ${req}`).join("\n")}

## Non-Functional Requirements

${output.non_functional_requirements.map((req: string, i: number) => `${i + 1}. ${req}`).join("\n")}

## Success Metrics

${output.success_metrics.map((metric: string, i: number) => `${i + 1}. ${metric}`).join("\n")}

## Assumptions

${output.assumptions.map((assumption: string, i: number) => `${i + 1}. ${assumption}`).join("\n")}

## Out of Scope (v1/MVP)

${output.out_of_scope.map((item: string, i: number) => `${i + 1}. ${item}`).join("\n")}

---
*Generated by PromptForge PRD Agent*
`;
  }

  /**
   * Format user stories output as markdown
   */
  private formatUserStoriesOutput(output: any): string {
    // Group stories by epic
    const storiesByEpic = new Map<string, any[]>();
    output.stories.forEach((story: any) => {
      if (!storiesByEpic.has(story.epic)) {
        storiesByEpic.set(story.epic, []);
      }
      storiesByEpic.get(story.epic).push(story);
    });

    return `# User Stories & Development Plan

## User Personas

${output.personas
  .map(
    (persona: any) => `### ${persona.name} — ${persona.role}

**Tech Proficiency:** ${persona.tech_proficiency}

**Goals:**
${persona.goals.map((goal: string) => `- ${goal}`).join("\n")}

**Pain Points:**
${persona.pain_points.map((pain: string) => `- ${pain}`).join("\n")}
`
  )
  .join("\n")}

---

## Epics Overview

${output.epics
  .map(
    (epic: any, i: number) => `${i + 1}. **${epic.name}** (${epic.stories_count} ${epic.stories_count === 1 ? "story" : "stories"})
   ${epic.description}`
  )
  .join("\n\n")}

---

## User Stories by Epic

${output.epics
  .map((epic: any) => {
    const epicStories = storiesByEpic.get(epic.name) || [];
    return `### Epic: ${epic.name}

${epicStories
  .map(
    (story: any) => `#### ${story.id}: ${story.title}

**Story:** ${story.story}

**Persona:** ${story.persona}  
**Priority:** ${story.priority.toUpperCase()}  
**Story Points:** ${story.story_points}

**Acceptance Criteria:**
${story.acceptance_criteria.map((criteria: string, i: number) => `${i + 1}. ${criteria}`).join("\n")}
`
  )
  .join("\n")}`;
  })
  .join("\n---\n\n")}

---

## Sprint Plan

${output.sprint_suggestions
  .map(
    (sprint: any) => `### Sprint ${sprint.sprint_number} — ${sprint.total_points} points

**Focus:** ${sprint.focus}

**Stories:**
${sprint.story_ids.map((id: string) => `- ${id}: ${output.stories.find((s: any) => s.id === id)?.title || "Unknown"}`).join("\n")}
`
  )
  .join("\n")}

---

## Summary

- **Total Personas:** ${output.personas.length}
- **Total Epics:** ${output.epics.length}
- **Total Stories:** ${output.stories.length}
- **Planned Sprints:** ${output.sprint_suggestions.length}
- **Total Story Points:** ${output.stories.reduce((sum: number, story: any) => sum + story.story_points, 0)}

---
*Generated by PromptForge User Stories Agent*
`;
  }

  /**
   * Format architecture output as markdown
   */
  private formatArchitectureOutput(output: any): string {
    if (typeof output === "string" && output.trim()) {
      return output.trim();
    }
    if (output && typeof output === "object" && typeof output.rawMarkdown === "string" && output.rawMarkdown.trim()) {
      return output.rawMarkdown.trim();
    }

    return `# System Architecture

## Architecture Pattern

**${output.architecture_pattern}**

### Decision Rationale
${output.decision_rationale}

---

## Technology Stack

### Frontend
- **Framework:** ${output.frontend.framework}
- **State Management:** ${output.frontend.state_management}
- **Styling:** ${output.frontend.styling}

**Key Libraries:**
${output.frontend.libraries.map((lib: string) => `- ${lib}`).join("\n")}

### Backend
- **Runtime:** ${output.backend.runtime}
- **Framework:** ${output.backend.framework}

**Key Libraries:**
${output.backend.libraries.map((lib: string) => `- ${lib}`).join("\n")}

### Database
- **Primary Database:** ${output.database.primary}
- **Caching:** ${output.database.caching}
${output.database.search ? `- **Search Engine:** ${output.database.search}` : ""}

### Authentication
- **Strategy:** ${output.auth.strategy}
- **Implementation:** ${output.auth.implementation}

### Storage
- **File Storage:** ${output.storage.files}
${output.storage.cdn ? `- **CDN:** ${output.storage.cdn}` : ""}

---

## API Architecture

### Internal APIs
${output.apis.internal.map((api: string, i: number) => `${i + 1}. ${api}`).join("\n")}

### External APIs
${output.apis.external.map((api: string) => `- ${api}`).join("\n")}

---

## Infrastructure

- **Hosting:** ${output.infrastructure.hosting}
- **CI/CD:** ${output.infrastructure.ci_cd}
- **Monitoring:** ${output.infrastructure.monitoring}
- **Logging:** ${output.infrastructure.logging}

---

## Scalability

### Scaling Approach
${output.scalability.scaling_approach}

### Potential Bottlenecks
${output.scalability.bottlenecks.map((bottleneck: string, i: number) => `${i + 1}. ${bottleneck}`).join("\n")}

### Mitigation Strategies
${output.scalability.mitigation_strategies.map((strategy: string, i: number) => `${i + 1}. ${strategy}`).join("\n")}

---

## Security Considerations

${output.security_considerations.map((consideration: string, i: number) => `${i + 1}. ${consideration}`).join("\n")}

---
*Generated by PromptForge Architecture Agent*
`;
  }

  /**
   * Format database output as markdown
   */
  private formatDatabaseOutput(output: any): string {
    if (typeof output === "string" && output.trim()) {
      return output.trim();
    }
    if (output && typeof output === "object" && typeof output.rawMarkdown === "string" && output.rawMarkdown.trim()) {
      return output.rawMarkdown.trim();
    }

    return `# Database Schema

## Database Type
${output.database_type}

---

## Tables

${output.tables
  .map(
    (table: any) => `### ${table.name}

${table.description}

| Column | Type | Constraints |
|--------|------|-------------|
${table.fields.map((field: any) => `| ${field.name} | ${field.type} | ${field.constraints} |`).join("\n")}
`
  )
  .join("\n")}

---

## Relationships

${output.relationships.map((rel: string, i: number) => `${i + 1}. ${rel}`).join("\n")}

---

## Indexes

\`\`\`sql
${output.indexes.join("\n")}
\`\`\`

---

## Design Notes

${output.design_notes.map((note: string, i: number) => `${i + 1}. ${note}`).join("\n")}

---
*Generated by PromptForge Database Agent*
`;
  }

  /**
   * Format backend output as markdown
   */
  private formatBackendOutput(output: any): string {
    if (typeof output === "string" && output.trim()) {
      return output.trim();
    }
    if (output && typeof output === "object" && typeof output.rawMarkdown === "string" && output.rawMarkdown.trim()) {
      return output.rawMarkdown.trim();
    }

    return `# Backend Architecture

## Services

${output.services
  .map(
    (service: any) => `### ${service.name}

**Responsibility:** ${service.responsibility}

**Endpoints:**
${service.endpoints.map((endpoint: string) => `- ${endpoint}`).join("\n")}

**Dependencies:**
${service.dependencies.map((dep: string) => `- ${dep}`).join("\n")}
`
  )
  .join("\n")}

---

## Middleware

${output.middleware.map((m: string, i: number) => `${i + 1}. ${m}`).join("\n")}

---

## Error Handling

${output.error_handling.map((e: string, i: number) => `${i + 1}. ${e}`).join("\n")}

---

## Validation Strategy

${output.validation_strategy}

---

## Authentication Flow

${output.authentication_flow}

---

## Business Logic Notes

${output.business_logic_notes.map((note: string, i: number) => `${i + 1}. ${note}`).join("\n")}

---
*Generated by PromptForge Backend Agent*
`;
  }

  /**
   * Format frontend output as markdown
   */
  private formatFrontendOutput(output: any): string {
    if (typeof output === "string" && output.trim()) {
      return output.trim();
    }
    if (output && typeof output === "object" && typeof output.rawMarkdown === "string" && output.rawMarkdown.trim()) {
      return output.rawMarkdown.trim();
    }

    return `# Frontend Architecture

## Pages

${output.pages
  .map(
    (page: any) => `### ${page.name}

**Route:** \`${page.route}\`

**Purpose:** ${page.purpose}

**Components:**
${page.components.map((comp: string) => `- ${comp}`).join("\n")}
`
  )
  .join("\n")}

---

## Reusable Components

${output.components
  .map(
    (comp: any) => `### ${comp.name}

**Type:** ${comp.type}

**Props:**
${comp.props.map((prop: string) => `- ${prop}`).join("\n")}
`
  )
  .join("\n")}

---

## State Management

${output.state_management.map((s: string, i: number) => `${i + 1}. ${s}`).join("\n")}

---

## Routing Strategy

${output.routing_strategy}

---

## Styling Approach

${output.styling_approach}

---

## Performance Optimizations

${output.performance_optimizations.map((opt: string, i: number) => `${i + 1}. ${opt}`).join("\n")}

---
*Generated by PromptForge Frontend Agent*
`;
  }

  /**
   * Format API output as markdown
   */
  private formatApiOutput(output: any): string {
    if (typeof output === "string" && output.trim()) {
      return output.trim();
    }
    if (output && typeof output === "object" && typeof output.rawMarkdown === "string" && output.rawMarkdown.trim()) {
      return output.rawMarkdown.trim();
    }

    return `# API Specification

## Base Configuration

- **Base URL:** ${output.base_url}
- **API Version:** ${output.version}

---

## Authentication

- **Type:** ${output.authentication.type}
- **Header:** ${output.authentication.header}
- **Token Format:** ${output.authentication.token_format}

---

## Endpoints

${output.endpoints
  .map(
    (endpoint: any) => `### ${endpoint.method} ${endpoint.path}

${endpoint.description}

- **Auth Required:** ${endpoint.auth_required ? "Yes" : "No"}
- **Rate Limit:** ${endpoint.rate_limit}
${endpoint.request_body ? `- **Request Body:** ${endpoint.request_body}` : ""}
- **Response:** ${endpoint.response}
`
  )
  .join("\n")}

---

## Error Responses

| Code | Message | Description |
|------|---------|-------------|
${output.error_responses
  .map((err: any) => `| ${err.code} | ${err.message} | ${err.description} |`)
  .join("\n")}

---

## Rate Limiting

${output.rate_limiting}

---

## Pagination Strategy

${output.pagination_strategy}

---
*Generated by PromptForge API Agent*
`;
  }

  /**
   * Get documents for project
   */
  async getDocumentsForProject(projectId: string) {
    return db.query.documents.findMany({
      where: (docs, { eq, and }) => and(eq(docs.projectId, projectId), eq(docs.isActive, true)),
      orderBy: (docs, { desc }) => [desc(docs.createdAt)],
    });
  }

  /**
   * Get specific document
   */
  async getDocument(documentId: string) {
    return db.query.documents.findFirst({
      where: (docs, { eq }) => eq(docs.id, documentId),
    });
  }

  /**
   * Get latest document of type for project
   */
  async getLatestDocument(projectId: string, documentType: string) {
    return db.query.documents.findFirst({
      where: (docs, { eq, and }) =>
        and(
          eq(docs.projectId, projectId),
          eq(docs.documentType, documentType as any),
          eq(docs.isActive, true)
        ),
      orderBy: (docs, { desc }) => [desc(docs.version), desc(docs.createdAt)],
    });
  }

  /**
   * Deactivate old versions
   */
  async deactivateOldVersions(projectId: string, documentType: string) {
    const { eq, and } = await import("drizzle-orm");
    
    await db
      .update(documents)
      .set({ isActive: false })
      .where(
        and(
          eq(documents.projectId, projectId),
          eq(documents.documentType, documentType as any)
        )
      );
  }

  /**
   * Update document content (user edit)
   * Keeps same version number — this is a user edit, not a new generation.
   */
  async updateDocument(documentId: string, content: string, title?: string) {
    const { eq } = await import("drizzle-orm");

    const updateValues: Record<string, unknown> = {
      content,
      updatedAt: new Date(),
    };
    if (title !== undefined) {
      updateValues.title = title;
    }

    const [updated] = await db
      .update(documents)
      .set(updateValues)
      .where(eq(documents.id, documentId))
      .returning();

    return updated;
  }

  /**
   * Get previous versions for a document type within a project.
   * The active document is the current version shown by the viewer, not
   * history. A first-generation document therefore correctly returns [].
   */
  async getVersionHistory(projectId: string, documentType: string, title?: string) {
    return db.query.documents.findMany({
      where: (docs, { eq, and }) =>
        and(
          eq(docs.projectId, projectId),
          eq(docs.documentType, documentType as any),
          ...(title ? [eq(docs.title, title)] : []),
          eq(docs.isActive, false),
        ),
      orderBy: (docs, { desc }) => [desc(docs.version), desc(docs.createdAt)],
    });
  }

  /**
   * Restore a specific document version.
   * Deactivates the current active version, then marks the target document as active.
   */
  async restoreVersion(documentId: string, projectId: string, documentType: string, title: string) {
    return db.transaction(async tx => {
      await tx.select({ id: projects.id }).from(projects)
        .where(eq(projects.id, projectId)).for("update");
      const scope = and(
        eq(documents.projectId, projectId),
        eq(documents.documentType, documentType as typeof documents.documentType.enumValues[number]),
        eq(documents.title, title),
      );
      const target = and(scope, eq(documents.id, documentId));
      const [existing] = await tx.select({ id: documents.id }).from(documents).where(target);
      if (!existing) throw new Error("Document version not found");
      await tx.update(documents).set({ isActive: false, updatedAt: new Date() })
        .where(and(scope, ne(documents.id, documentId)));
      const [restored] = await tx.update(documents).set({ isActive: true, updatedAt: new Date() })
        .where(target).returning();
      return restored;
    });
  }



  /**
   * Format security output as markdown
   */
  private formatSecurityOutput(output: any): string {
    return `# Security Architecture

## Authentication Security

**Strategy:** ${output.authentication_security.strategy}

**Session Management:** ${output.authentication_security.session_management}

**Password Requirements:** ${output.authentication_security.password_requirements}

**Implementation Notes:**
${output.authentication_security.implementation_notes.map((note: string, i: number) => `${i + 1}. ${note}`).join("\n")}

---

## Authorization Security

**Model:** ${output.authorization_security.model}

**Role Definitions:**
${output.authorization_security.role_definitions.map((role: string) => `- ${role}`).join("\n")}

**Implementation:**
${output.authorization_security.implementation.map((impl: string, i: number) => `${i + 1}. ${impl}`).join("\n")}

---

## Data Security

**Encryption at Rest:** ${output.data_security.encryption_at_rest}

**Encryption in Transit:** ${output.data_security.encryption_in_transit}

**Data Retention:** ${output.data_security.data_retention}

**Sensitive Data Handling:**
${output.data_security.sensitive_data_handling.map((item: string, i: number) => `${i + 1}. ${item}`).join("\n")}

---

## API Security

**Rate Limiting:** ${output.api_security.rate_limiting}

**CSRF Protection:** ${output.api_security.csrf_protection}

**CORS Policy:** ${output.api_security.cors_policy}

**Input Validation:**
${output.api_security.input_validation.map((val: string, i: number) => `${i + 1}. ${val}`).join("\n")}

---

## Infrastructure Security

**Secrets Management:** ${output.infrastructure_security.secrets_management}

**Backup Strategy:** ${output.infrastructure_security.backup_strategy}

**Network Security:**
${output.infrastructure_security.network_security.map((item: string, i: number) => `${i + 1}. ${item}`).join("\n")}

**Logging & Monitoring:**
${output.infrastructure_security.logging_monitoring.map((item: string, i: number) => `${i + 1}. ${item}`).join("\n")}

---

## Compliance

**Standards:** ${output.compliance.standards.join(", ")}

**Audit Trail:** ${output.compliance.audit_trail}

**Requirements:**
${output.compliance.requirements.map((req: string, i: number) => `${i + 1}. ${req}`).join("\n")}

---

## Threat Model

${output.threat_model
  .map(
    (threat: any) => `### ${threat.severity.toUpperCase()}: ${threat.threat}

**Likelihood:** ${threat.likelihood}

**Mitigation:** ${threat.mitigation}
`
  )
  .join("\n")}

---

## Security Checklist

${output.security_checklist.map((item: string) => `- [ ] ${item}`).join("\n")}

---
*Generated by PromptForge Security Agent*
`;
  }

  /**
   * Format roadmap output as markdown
   */
  private formatRoadmapOutput(output: any): string {
    return `# Implementation Roadmap

## Project Timeline

**Total Duration:** ${output.project_timeline.total_duration_weeks} weeks

### Implementation Strategy
${output.implementation_strategy}

---

## Phases

${output.project_timeline.phases
  .map(
    (phase: any) => `### Phase ${phase.phase_number}: ${phase.name}

**Duration:** ${phase.duration_weeks} weeks

${phase.description}

**Deliverables:**
${phase.deliverables.map((deliverable: string, i: number) => `${i + 1}. ${deliverable}`).join("\n")}

**Dependencies:**
${phase.dependencies.map((dep: string) => `- ${dep}`).join("\n")}

**Risks:**
${phase.risks.map((risk: string) => `- ${risk}`).join("\n")}
`
  )
  .join("\n")}

---

## Technical Milestones

${output.technical_milestones
  .map(
    (milestone: any) => `### ${milestone.name}

${milestone.description}

**Estimated Effort:** ${milestone.estimated_effort}

**Completion Criteria:**
${milestone.completion_criteria.map((criteria: string, i: number) => `${i + 1}. ${criteria}`).join("\n")}
`
  )
  .join("\n")}

---

## Team Requirements

### Recommended Team Size
${output.team_requirements.team_size_recommendation}

### Required Roles
${output.team_requirements.roles_needed.map((role: string) => `- ${role}`).join("\n")}

### Key Skills Needed
${output.team_requirements.skill_requirements.map((skill: string) => `- ${skill}`).join("\n")}

---

## Success Metrics

${output.success_metrics.map((metric: string, i: number) => `${i + 1}. ${metric}`).join("\n")}

---

## Risk Mitigation

${output.risk_mitigation.map((strategy: string, i: number) => `${i + 1}. ${strategy}`).join("\n")}

---

## Deployment Strategy

${output.deployment_strategy}

---
*Generated by PromptForge Roadmap Agent*
`;
  }

  /**
   * Format prompt generator output as markdown
   */
  private formatPromptGeneratorOutput(output: any): string {
    const blueprint =
      typeof output.cursor_blueprint === "string" && output.cursor_blueprint.trim()
        ? output.cursor_blueprint.trim()
        : "";
    const rules =
      typeof output.cursor_rules === "string" && output.cursor_rules.trim()
        ? output.cursor_rules.trim()
        : "";
    const codingPrompts = Array.isArray(output.coding_prompts)
      ? output.coding_prompts
      : [];

    const sections: string[] = [
      `# Cursor-Ready Handoff`,
      ``,
      `## Project Context`,
      ``,
      output.project_context_summary || "",
    ];

    if (blueprint) {
      sections.push(
        ``,
        `---`,
        ``,
        `## Paste into Cursor`,
        ``,
        `Copy the blueprint below into a new Cursor agent chat to execute this plan.`,
        ``,
        blueprint,
      );
    }

    if (rules) {
      sections.push(
        ``,
        `---`,
        ``,
        `## Cursor Project Rules`,
        ``,
        `Add these as project rules / \`.cursorrules\`:`,
        ``,
        "```",
        rules,
        "```",
      );
    }

    if (codingPrompts.length > 0) {
      sections.push(
        ``,
        `---`,
        ``,
        `## Supporting Coding Prompts`,
        ``,
        ...codingPrompts.map(
          (prompt: any) => `### ${prompt.tool} — ${prompt.purpose}

**Prompt:**
\`\`\`
${prompt.prompt}
\`\`\`

**Context Instructions:**
${(prompt.context_instructions || []).map((instruction: string, i: number) => `${i + 1}. ${instruction}`).join("\n")}

**Best Practices:**
${(prompt.best_practices || []).map((practice: string, i: number) => `${i + 1}. ${practice}`).join("\n")}
`,
        ),
      );
    }

    const general = Array.isArray(output.general_instructions)
      ? output.general_instructions
      : [];
    const style = Array.isArray(output.code_style_guidelines)
      ? output.code_style_guidelines
      : [];
    const debugging = Array.isArray(output.debugging_prompts)
      ? output.debugging_prompts
      : [];
    const optimization = Array.isArray(output.optimization_prompts)
      ? output.optimization_prompts
      : [];

    if (general.length) {
      sections.push(
        ``,
        `---`,
        ``,
        `## General AI Coding Instructions`,
        ``,
        general.map((instruction: string, i: number) => `${i + 1}. ${instruction}`).join("\n"),
      );
    }
    if (style.length) {
      sections.push(
        ``,
        `---`,
        ``,
        `## Code Style Guidelines`,
        ``,
        style.map((guideline: string, i: number) => `${i + 1}. ${guideline}`).join("\n"),
      );
    }
    if (debugging.length) {
      sections.push(
        ``,
        `---`,
        ``,
        `## Debugging Prompts`,
        ``,
        debugging.map((prompt: string, i: number) => `${i + 1}. ${prompt}`).join("\n"),
      );
    }
    if (optimization.length) {
      sections.push(
        ``,
        `---`,
        ``,
        `## Optimization Prompts`,
        ``,
        optimization.map((prompt: string, i: number) => `${i + 1}. ${prompt}`).join("\n"),
      );
    }

    sections.push(``, `---`, `*Generated by PromptForge Prompt Generator Agent*`, ``);
    return sections.join("\n");
  }

  /**
   * Format validation output as markdown
   */
  private formatValidationOutput(output: any): string {
    return `# Project Validation Report

## Overall Assessment

**Consistency Score:** ${output.overall_consistency_score}/100

${output.validation_summary}

---

## Consistency Checks

${output.consistency_checks
  .map(
    (check: any) => {
      const statusIcon = check.status === "pass" ? "✅" : check.status === "warning" ? "⚠️" : "❌";
      return `### ${statusIcon} ${check.check_name}

**Status:** ${check.status.toUpperCase()}

${check.details}

**Documents Involved:** ${check.documents_involved.join(", ")}
`;
    }
  )
  .join("\n")}

---

## Validation Issues

${output.validation_issues.length === 0 
  ? "No critical issues found! 🎉"
  : output.validation_issues
      .map(
        (issue: any) => {
          const severityIcon = issue.severity === "critical" ? "🔴" : issue.severity === "major" ? "🟡" : "🔵";
          return `### ${severityIcon} ${issue.type} (${issue.severity.toUpperCase()})

${issue.description}

**Recommendation:** ${issue.recommendation}

**Affected Documents:** ${issue.affected_documents.join(", ")}
`;
        }
      )
      .join("\n")}

---

## Completeness Analysis

**Coverage:** ${output.completeness_analysis.coverage_percentage}%

${output.completeness_analysis.missing_elements.length > 0 
  ? `### Missing Elements
${output.completeness_analysis.missing_elements.map((element: string) => `- ${element}`).join("\n")}
`
  : "### All Required Elements Present ✅"}

### Recommendations
${output.completeness_analysis.recommendations.map((rec: string, i: number) => `${i + 1}. ${rec}`).join("\n")}

---

## Quality Assessment

### Documentation Quality
${output.quality_assessment.documentation_quality}

### Technical Feasibility
${output.quality_assessment.technical_feasibility}

### Implementation Readiness
${output.quality_assessment.implementation_readiness}

---

## Final Recommendations

${output.final_recommendations.map((rec: string, i: number) => `${i + 1}. ${rec}`).join("\n")}

---
*Generated by PromptForge Validation Agent*
`;
  }
}

export const documentStore = new DocumentStore();
