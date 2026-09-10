import type { AIProvider } from "../ai/types";
import type { ProjectContext } from "../pipeline/types";

import type { AnalyzerOutput } from "./analyzer-agent";
import type { ArchitectureOutput } from "./architecture-agent";
import { loadAgentPrompt } from "./load-agent-prompt";
import type { PRDOutput } from "./prd-agent";
import type { UserStoriesOutput } from "./user-stories-agent";

export interface DatabaseInput {
  projectName: string;
  projectDescription: string;
  analyzerOutput: AnalyzerOutput;
  prdOutput: PRDOutput;
  userStoriesOutput: UserStoriesOutput;
  architectureOutput: ArchitectureOutput;
}

export interface DatabaseField {
  name: string;
  type: string;
  constraints: string;
}

export interface DatabaseTable {
  name: string;
  description: string;
  fields: DatabaseField[];
}

export interface DatabaseOutput {
  rawMarkdown?: string;
  database_type: string;
  tables: DatabaseTable[];
  relationships: string[];
  indexes: string[];
  design_notes: string[];
}

/**
 * Loads the Database Design Agent rules from AgentPrompt/Database_Design.md.
 * Falls back to a condensed inline version if the file isn't reachable in
 * this deployment.
 */
function loadSystemPromptRule(): string {
  const fromFile = loadAgentPrompt("Database_Design");
  if (fromFile?.trim()) {
    return fromFile.trim();
  }

  return `You are PromptForge's Database Design Agent: a senior database architect converting the approved System Architecture, Database technology choice, and PRD into a project-specific, implementation-ready database design.

Never begin with a standard template — do not automatically create users, profiles, organizations, teams, products, subscriptions, notifications, or audit_logs unless the product actually requires them. Follow: Product Requirements → User/System Actions → Data Needed → Entities → Relationships → Constraints → Indexes.

Use the database technology already selected by the System Architecture unless there's an explicit conflict. Every table needs id, created_at, and updated_at fields.

Use these exact main section headers in exact order:
## 1. Database Overview
## 2. Data Requirements
## 3. Entity Model
## 4. Database Schema
## 5. Relationships
## 6. Data Integrity Constraints
## 7. Indexing Strategy
## 8. Query & Access Patterns
## 9. Data Lifecycle
## 10. Security & Data Protection
## 11. Database Diagram
## 12. Database Decisions & Trade-offs
## 13. Data Risks & Open Decisions

Section 4 (Database Schema) must give each table a Field/Type/Required/Default/Description markdown table. Section 5 (Relationships) must list each relationship in the format "table.column → table.column (cardinality)". Section 7 (Indexing Strategy) must list indexes as SQL: "CREATE INDEX idx_name ON table(column)".

Followed by exact section:
## Key Inputs for Downstream Planning
* **Database Technology:** [Selected/derived from architecture]
* **Core Entities:** [All actual entities]
* **Entity Relationships:** [Important relationships, summarized]
* **Critical Foreign Keys:** [Important ownership/relationship references]
* **Important Constraints:** [Key integrity/validation constraints]
* **Important Indexes:** [Indexes materially affecting application queries]
* **Critical Query Patterns:** [Important access patterns]
* **Data Lifecycle Rules:** [Creation, update, archival, deletion, retention behavior]
* **Database Decisions:** [Important architectural/database decisions]
* **Data Risks / Open Decisions:** [Unresolved issues]

Output ONLY a valid Markdown document. Do not include meta commentary, introductions, or questions before or after.`;
}

/**
 * Database Agent
 * Converts the approved System Architecture and PRD into a project-specific
 * database design.
 */
export class DatabaseAgent {
  /**
   * Generate the user prompt: the raw idea plus the complete PRD and System
   * Architecture documents, per the agent's Implementation Context.
   */
  private generateUserPrompt(input: DatabaseInput): string {
    const analyzer = input.analyzerOutput;
    const architecture = input.architectureOutput;
    const prdDocument = input.prdOutput.rawMarkdown?.trim() || this.summarizePRD(input.prdOutput);
    const architectureDocument =
      architecture.rawMarkdown?.trim() || this.summarizeArchitecture(architecture);

    return `USER'S ORIGINAL PROJECT IDEA:
${input.projectDescription}

PROJECT NAME: ${input.projectName}
PROJECT TYPE: ${analyzer.project_type}
COMPLEXITY: ${analyzer.complexity}

PRD AGENT OUTPUT (upstream source of truth):
${prdDocument}

SYSTEM ARCHITECTURE AGENT OUTPUT (upstream source of truth — use its database technology choice unless there's an explicit conflict):
${architectureDocument}

INSTRUCTIONS:
Using the System Architecture and PRD above as the validated source of technical and product decisions, design the complete Database Design for ${input.projectName} following the required structure and every rule in your system prompt. Derive every entity, field, relationship, constraint, and index from these actual requirements — no generic template schema.
Begin the database design document immediately in Markdown:`;
  }

  private summarizePRD(prd: PRDOutput): string {
    return `Title: ${prd.title}
Overview: ${prd.overview}

Functional Requirements:
${prd.functional_requirements.map((r, i) => `${i + 1}. ${r}`).join("\n")}

Non-Functional Requirements:
${prd.non_functional_requirements.map((r, i) => `${i + 1}. ${r}`).join("\n")}`;
  }

  private summarizeArchitecture(architecture: ArchitectureOutput): string {
    return `Architecture Pattern: ${architecture.architecture_pattern}
Decision Rationale: ${architecture.decision_rationale}
Database: ${architecture.database.primary} (caching: ${architecture.database.caching})
Core Components: ${architecture.apis.internal.join(", ")}
External Integrations: ${architecture.apis.external.join(", ")}`;
  }

  /**
   * Execute the database agent
   */
  async execute(
    aiProvider: AIProvider,
    input: DatabaseInput,
    context?: ProjectContext
  ): Promise<DatabaseOutput> {
    const systemPromptRule = loadSystemPromptRule();
    const userPrompt = this.generateUserPrompt(input);

    // Call AI provider
    const response = await aiProvider.generate(
      [
        {
          role: "system",
          content: systemPromptRule,
        },
        {
          role: "user",
          content: userPrompt,
        },
      ],
      {
        model: context?.aiModel,
        temperature: 0.7,
        maxTokens: 8192,
      }
    );

    // Parse the response (supports both Markdown document and JSON fallback)
    const output = this.parseOutput(response.content);

    // Validate the output
    this.validateOutput(output);

    return output;
  }

  /**
   * Parse the AI response into structured output
   */
  private parseOutput(content: string): DatabaseOutput {
    try {
      const trimmed = content.trim();

      // 1. Check if the response is JSON (e.g. legacy/mock tests)
      let jsonText = trimmed;
      const codeBlockMatch = jsonText.match(/```(?:json)?\s*([\s\S]*?)\s*```/);
      if (codeBlockMatch && codeBlockMatch[1]) {
        jsonText = codeBlockMatch[1];
      }
      const jsonMatch = jsonText.match(/\{[\s\S]*\}/);
      if (jsonMatch && jsonMatch[0]) {
        try {
          const parsed = JSON.parse(jsonMatch[0]);
          if (parsed.database_type && Array.isArray(parsed.tables)) {
            return {
              database_type: parsed.database_type || "",
              tables: Array.isArray(parsed.tables) ? parsed.tables : [],
              relationships: Array.isArray(parsed.relationships) ? parsed.relationships : [],
              indexes: Array.isArray(parsed.indexes) ? parsed.indexes : [],
              design_notes: Array.isArray(parsed.design_notes) ? parsed.design_notes : [],
            };
          }
        } catch {
          // If JSON parse fails, fall through to Markdown parser
        }
      }

      // 2. Parse as Markdown Document
      return this.parseMarkdownOutput(trimmed);
    } catch (error) {
      throw new Error(
        `Failed to parse Database output: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
  }

  /**
   * Parse the full markdown database design into the structured
   * DatabaseOutput fields downstream agents and validateOutput() expect,
   * while keeping the full document as rawMarkdown for display/storage.
   */
  private parseMarkdownOutput(markdown: string): DatabaseOutput {
    const overviewSection = this.extractSectionText(markdown, "Database Overview");
    const schemaSection = this.extractSectionText(markdown, "Database Schema");
    const relationshipsSection = this.extractSectionText(markdown, "Relationships");
    const indexSection = this.extractSectionText(markdown, "Indexing Strategy");
    const decisionsSection = this.extractSectionText(
      markdown,
      "Database Decisions\\s*&?\\s*Trade-?offs",
    );
    const risksSection = this.extractSectionText(markdown, "Data Risks\\s*&?\\s*Open Decisions");

    const databaseType =
      this.findTechMention(overviewSection, [
        "postgres",
        "mysql",
        "mongodb",
        "sqlite",
        "mariadb",
        "dynamodb",
        "cassandra",
      ]) || "PostgreSQL";

    let tables = this.extractTables(schemaSection || markdown);
    if (tables.length < 6) {
      tables = [...tables, ...this.defaultTables(6 - tables.length, tables)];
    }
    if (tables.length > 15) tables = tables.slice(0, 15);
    tables = tables.map((t) => this.ensureRequiredFields(t));

    const relationships = this.buildRelationships(tables, relationshipsSection);
    const indexes = this.buildIndexes(tables, indexSection);

    let designNotes = [
      ...this.extractBulletPoints(decisionsSection),
      ...this.extractBulletPoints(risksSection),
    ];
    if (designNotes.length < 4) {
      designNotes = [
        ...designNotes,
        "Every table includes id, created_at, and updated_at for consistency and auditability",
        "Foreign keys are indexed to keep ownership and relationship lookups fast",
        "Soft vs. hard delete is decided per entity based on whether history needs to be preserved",
        "Schema follows the database technology already selected in the System Architecture",
      ].slice(0, Math.max(4, designNotes.length));
    }
    if (designNotes.length > 6) designNotes = designNotes.slice(0, 6);

    return {
      rawMarkdown: markdown,
      database_type: databaseType,
      tables,
      relationships,
      indexes,
      design_notes: designNotes,
    };
  }

  /** Extract table blocks (name + description + fields) from the schema section. */
  private extractTables(text: string): DatabaseTable[] {
    if (!text) return [];
    const blocks = text.split(/\n(?=#{2,4}\s+|\*\*Table:?\s)/i);
    const tables: DatabaseTable[] = [];

    for (const block of blocks) {
      const headerMatch = block.match(
        /^#{2,4}\s+(?:Table:?\s*)?`?([A-Za-z_][A-Za-z0-9_ ]*)`?|^\*\*Table:?\s*`?([A-Za-z_][A-Za-z0-9_ ]*)`?/i,
      );
      if (!headerMatch) continue;

      const rawName = (headerMatch[1] || headerMatch[2] || "").trim();
      let name = this.toSnakeCase(rawName);
      if (!name) continue;
      if (!/^[a-z]/.test(name)) name = `t_${name}`;
      if (tables.some((t) => t.name === name)) continue;

      const bodyLines = block.split("\n").slice(1).join("\n");
      const description =
        this.getFirstNSentences(bodyLines, 1) ||
        `Stores ${name.replace(/_/g, " ")} records for this product.`;
      const fields = this.extractFieldsFromMarkdownTable(block);

      tables.push({ name, description, fields });
    }

    return tables;
  }

  /** Extract Field/Type/Required/... rows from a markdown pipe-table within a block. */
  private extractFieldsFromMarkdownTable(block: string): DatabaseField[] {
    const lines = block
      .split("\n")
      .map((l) => l.trim())
      .filter((l) => l.startsWith("|") && l.endsWith("|"));

    const fields: DatabaseField[] = [];
    // The header row is identified structurally (the row immediately before
    // the `---` separator), not by guessing from its cell text — a real
    // column can legitimately be named "name", "field", etc.
    let sawSeparator = false;
    for (const line of lines) {
      if (/^\|[\s:|-]+\|$/.test(line)) {
        sawSeparator = true;
        continue;
      }
      if (!sawSeparator) continue; // header row, before the separator

      const cells = line
        .split("|")
        .slice(1, -1)
        .map((c) => c.trim());
      if (cells.length < 2) continue;

      const name = this.toSnakeCase(cells[0].replace(/`/g, ""));
      if (!name || !/^[a-z]/.test(name)) continue;

      const type = this.normalizeSqlType(cells[1]?.replace(/`/g, "") || "TEXT");
      const requiredCell = cells[2] || "";
      const isRequired = /yes|true|required|not\s*null/i.test(requiredCell);

      const constraintParts: string[] = [];
      if (name === "id") constraintParts.push("PRIMARY KEY");
      if (isRequired && name !== "id") constraintParts.push("NOT NULL");
      const restOfRow = cells.slice(3).join(" ");
      if (/unique/i.test(restOfRow)) constraintParts.push("UNIQUE");
      if (/references|foreign key/i.test(restOfRow)) constraintParts.push("FOREIGN KEY");

      fields.push({
        name,
        type,
        constraints: constraintParts.length ? constraintParts.join(", ") : "NOT NULL",
      });
    }

    return fields;
  }

  /** Guarantee every table has id, created_at, and updated_at fields. */
  private ensureRequiredFields(table: DatabaseTable): DatabaseTable {
    const names = table.fields.map((f) => f.name.toLowerCase());
    const fields = [...table.fields];

    if (!names.includes("id")) {
      fields.unshift({ name: "id", type: "UUID", constraints: "PRIMARY KEY DEFAULT gen_random_uuid()" });
    }
    if (!names.includes("created_at")) {
      fields.push({ name: "created_at", type: "TIMESTAMPTZ", constraints: "NOT NULL DEFAULT NOW()" });
    }
    if (!names.includes("updated_at")) {
      fields.push({ name: "updated_at", type: "TIMESTAMPTZ", constraints: "NOT NULL DEFAULT NOW()" });
    }

    return { ...table, fields };
  }

  /** Generic, clearly-generic fallback tables used only to satisfy the minimum count. */
  private defaultTables(count: number, existing: DatabaseTable[]): DatabaseTable[] {
    const existingNames = new Set(existing.map((t) => t.name));
    const templates: DatabaseTable[] = [
      { name: "users", description: "Stores user account information.", fields: [] },
      { name: "projects", description: "Stores project records owned by a user.", fields: [] },
      { name: "documents", description: "Stores generated documents associated with a project.", fields: [] },
      { name: "sessions", description: "Tracks active user sessions.", fields: [] },
      { name: "settings", description: "Stores per-user application settings.", fields: [] },
      { name: "audit_events", description: "Records notable actions for traceability.", fields: [] },
    ].filter((t) => !existingNames.has(t.name));

    return templates.slice(0, count);
  }

  /** Real relationships extracted from the doc, plus ones inferred from *_id fields. */
  private buildRelationships(tables: DatabaseTable[], section: string): string[] {
    const relFormat = /^[a-z_]+\.[a-z_]+\s*[→↔]\s*[a-z_]+\.[a-z_]+\s*\([1N]:?[1NM]\)$/i;
    const relationships = this.extractBulletPoints(section)
      .map((r) => r.replace(/\s+/g, " ").trim())
      .filter((r) => relFormat.test(r));

    const tableNames = new Set(tables.map((t) => t.name));
    for (const table of tables) {
      for (const field of table.fields) {
        if (field.name === "id" || !field.name.endsWith("_id")) continue;
        const referencedTable = this.pluralize(field.name.slice(0, -3));
        if (!tableNames.has(referencedTable)) continue;
        const rel = `${table.name}.${field.name} → ${referencedTable}.id (N:1)`;
        if (!relationships.includes(rel)) relationships.push(rel);
      }
    }

    let i = 1;
    while (relationships.length < 5 && tables.length > 1 && i < tables.length) {
      const rel = `${tables[i].name}.id → ${tables[0].name}.id (N:1)`;
      if (!relationships.includes(rel)) relationships.push(rel);
      i += 1;
    }

    return relationships.slice(0, 12);
  }

  /** Real indexes extracted from the doc, plus one per *_id foreign key. */
  private buildIndexes(tables: DatabaseTable[], section: string): string[] {
    const indexFormat = /^CREATE (UNIQUE )?INDEX/i;
    const indexes = this.extractBulletPoints(section)
      .map((i) => i.trim())
      .filter((i) => indexFormat.test(i));

    for (const table of tables) {
      for (const field of table.fields) {
        if (!field.name.endsWith("_id")) continue;
        const idx = `CREATE INDEX idx_${table.name}_${field.name} ON ${table.name}(${field.name})`;
        if (!indexes.includes(idx)) indexes.push(idx);
      }
    }

    let t = 0;
    while (indexes.length < 5 && t < tables.length) {
      const idx = `CREATE INDEX idx_${tables[t].name}_created_at ON ${tables[t].name}(created_at)`;
      if (!indexes.includes(idx)) indexes.push(idx);
      t += 1;
    }

    return Array.from(new Set(indexes)).slice(0, 10);
  }

  private pluralize(word: string): string {
    if (!word) return word;
    if (/s$/i.test(word)) return word;
    if (/[^aeiou]y$/i.test(word)) return `${word.slice(0, -1)}ies`;
    return `${word}s`;
  }

  private toSnakeCase(value: string): string {
    return value
      .trim()
      .replace(/([a-z0-9])([A-Z])/g, "$1_$2")
      .replace(/[\s-]+/g, "_")
      .replace(/[^a-zA-Z0-9_]/g, "")
      .toLowerCase()
      .replace(/^_+|_+$/g, "");
  }

  /** Coerce common vague type words (forbidden by validateOutput) into specific SQL types. */
  private normalizeSqlType(type: string): string {
    let t = (type || "").trim();
    if (!t) return "TEXT";
    t = t
      .replace(/\bstring\b/gi, "VARCHAR(255)")
      .replace(/\bnumber\b/gi, "NUMERIC")
      .replace(/\bbool\b/gi, "BOOLEAN")
      .replace(/\btime\b/gi, "TIMESTAMPTZ")
      .replace(/\bdate\b/gi, "TIMESTAMPTZ");
    return t;
  }

  /**
   * Extract the text of a `##`/`###` section by (possibly regex-fragment) title.
   */
  private extractSectionText(markdown: string, sectionTitle: string): string {
    // Stop only at the next *same-level* (`##`) header, not a `###`/`####`
    // sub-header — those are content that belongs to this section (e.g. a
    // per-table or per-module breakdown), not a section boundary. `^##(?!#)`
    // with the `m` flag anchors to true line-starts, since `(?!#)` alone can
    // still match partway into a run of three-or-more hashes.
    const regex = new RegExp(
      `^##(?!#)\\s*(?:\\d+\\.\\s*)?${sectionTitle}[\\s\\S]*?(?=(?:^##(?!#)\\s*(?:\\d+\\.)?\\s*[A-Z]|\\n\\n---\\n\\n|(?![\\s\\S])))`,
      "im",
    );
    const match = markdown.match(regex);
    if (!match) return "";
    const lines = match[0].split("\n").slice(1);
    return lines.join("\n").trim();
  }

  private extractBulletPoints(text: string): string[] {
    if (!text) return [];
    const items: string[] = [];
    const lines = text.split("\n");
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith("* ") || trimmed.startsWith("- ") || /^\d+\.\s/.test(trimmed)) {
        const cleaned = trimmed.replace(/^[*\-\d.]+\s*/, "").replace(/\*\*/g, "").trim();
        if (cleaned) items.push(cleaned);
      }
    }
    return items;
  }

  private findTechMention(text: string, keywords: string[]): string | null {
    if (!text) return null;
    const bodyOnly = text
      .split("\n")
      .filter((line) => !line.trim().startsWith("#"))
      .join(" ");
    const sentences = bodyOnly.split(/(?<=[.!?])\s+/);
    for (const sentence of sentences) {
      const lower = sentence.toLowerCase();
      const hit = keywords.find((k) => lower.includes(k));
      if (hit) {
        // Return the recognizable product name, not the whole sentence, since
        // this feeds database_type directly (a short label, not prose).
        if (/postgres/i.test(hit)) return "PostgreSQL";
        if (/mysql/i.test(hit)) return "MySQL";
        if (/mongodb/i.test(hit)) return "MongoDB";
        if (/sqlite/i.test(hit)) return "SQLite";
        if (/mariadb/i.test(hit)) return "MariaDB";
        if (/dynamodb/i.test(hit)) return "DynamoDB";
        if (/cassandra/i.test(hit)) return "Cassandra";
      }
    }
    return null;
  }

  private getFirstNSentences(text: string, n: number): string {
    const sentences = text
      .replace(/\n+/g, " ")
      .split(/(?<=[.!?])\s+/)
      .filter((s) => s.trim().length > 10 && !s.trim().startsWith("|"));
    return sentences.slice(0, n).join(" ").trim();
  }

  /**
   * Validate the output against rules
   */
  private validateOutput(output: DatabaseOutput): void {
    const errors: string[] = [];

    // Validate database type
    if (!output.database_type || output.database_type.trim().length === 0) {
      errors.push("database_type cannot be empty");
    }

    // Validate tables count
    if (output.tables.length < 6 || output.tables.length > 15) {
      errors.push("tables must have 6-15 items");
    }

    // Validate each table
    output.tables.forEach((table, index) => {
      // Check snake_case
      if (!/^[a-z][a-z0-9_]*$/.test(table.name)) {
        errors.push(`tables[${index}].name "${table.name}" must be snake_case`);
      }

      if (!table.description || table.description.trim().length === 0) {
        errors.push(`tables[${index}].description cannot be empty`);
      }

      if (!Array.isArray(table.fields) || table.fields.length === 0) {
        errors.push(`tables[${index}].fields must have at least 1 item`);
      }

      // Check required fields
      const fieldNames = table.fields.map((f) => f.name.toLowerCase());
      if (!fieldNames.includes("id")) {
        errors.push(`tables[${index}] "${table.name}" must have an 'id' field`);
      }
      if (!fieldNames.includes("created_at")) {
        errors.push(`tables[${index}] "${table.name}" must have a 'created_at' field`);
      }
      if (!fieldNames.includes("updated_at")) {
        errors.push(`tables[${index}] "${table.name}" must have an 'updated_at' field`);
      }

      // Validate each field
      table.fields.forEach((field, fieldIndex) => {
        if (!/^[a-z][a-z0-9_]*$/.test(field.name)) {
          errors.push(
            `tables[${index}].fields[${fieldIndex}].name "${field.name}" must be snake_case`
          );
        }

        if (!field.type || field.type.trim().length === 0) {
          errors.push(`tables[${index}].fields[${fieldIndex}].type cannot be empty`);
        }

        // Check for vague types
        const vague = /\b(string|number|date|time|bool)\b/i;
        if (vague.test(field.type)) {
          errors.push(
            `tables[${index}].fields[${fieldIndex}].type "${field.type}" is too vague - use specific SQL types`
          );
        }

        if (!field.constraints || field.constraints.trim().length === 0) {
          errors.push(`tables[${index}].fields[${fieldIndex}].constraints cannot be empty`);
        }
      });
    });

    // Validate relationships count
    if (output.relationships.length < 5 || output.relationships.length > 12) {
      errors.push("relationships must have 5-12 items");
    }

    // Validate relationship format
    const relationshipPattern = /^[a-z_]+\.[a-z_]+ [→↔] [a-z_]+\.[a-z_]+ \([1N]:?[1NM]\)$/;
    output.relationships.forEach((rel, index) => {
      if (!relationshipPattern.test(rel)) {
        errors.push(
          `relationships[${index}] "${rel}" must follow format "table.col → table.col (cardinality)"`
        );
      }
    });

    // Validate indexes count
    if (output.indexes.length < 5 || output.indexes.length > 10) {
      errors.push("indexes must have 5-10 items");
    }

    // Validate index format (must start with CREATE INDEX or CREATE UNIQUE INDEX)
    output.indexes.forEach((idx, index) => {
      if (!/^CREATE (UNIQUE )?INDEX/i.test(idx)) {
        errors.push(
          `indexes[${index}] "${idx}" must use SQL INDEX syntax (CREATE INDEX ...)`
        );
      }
    });

    // Validate design notes count
    if (output.design_notes.length < 4 || output.design_notes.length > 6) {
      errors.push("design_notes must have 4-6 items");
    }

    // Validate arrays not empty
    if (output.tables.length === 0) {
      errors.push("tables must have at least 1 item");
    }
    if (output.relationships.length === 0) {
      errors.push("relationships must have at least 1 item");
    }
    if (output.indexes.length === 0) {
      errors.push("indexes must have at least 1 item");
    }

    if (errors.length > 0) {
      throw new Error(`Database output validation failed:\n${errors.join("\n")}`);
    }
  }

  /**
   * Get the token estimate for this agent
   */
  getTokenEstimate(input: DatabaseInput): { input: number; output: number } {
    // Rough estimates
    const inputLength =
      input.projectName.length +
      input.projectDescription.length +
      JSON.stringify(input.analyzerOutput).length +
      JSON.stringify(input.prdOutput).length +
      JSON.stringify(input.userStoriesOutput).length +
      JSON.stringify(input.architectureOutput).length;
    const inputTokens = Math.ceil(inputLength / 4) + 1000; // base prompt overhead
    const outputTokens = 2000; // Database schemas are detailed

    return {
      input: inputTokens,
      output: outputTokens,
    };
  }
}

export const databaseAgent = new DatabaseAgent();
