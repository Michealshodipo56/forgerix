import type { AIProvider } from "../ai/types";
import type { ProjectContext } from "../pipeline/types";

import type { AnalyzerOutput } from "./analyzer-agent";
import type { ArchitectureOutput } from "./architecture-agent";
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
  database_type: string;
  tables: DatabaseTable[];
  relationships: string[];
  indexes: string[];
  design_notes: string[];
}

/**
 * Database Agent
 * Generates database schema design
 */
export class DatabaseAgent {
  /**
   * Generate the system prompt for the database agent
   */
  private generatePrompt(input: DatabaseInput): string {
    const analyzer = input.analyzerOutput;
    const prd = input.prdOutput;
    const userStories = input.userStoriesOutput;
    const architecture = input.architectureOutput;

    return `You are the DATABASE DESIGN AGENT - a database architect specializing in scalable, normalized database schemas.

Your task is to design a complete database schema based on the project requirements.

PROJECT CONTEXT:
Name: ${input.projectName}
Description: ${input.projectDescription}
Type: ${analyzer.project_type}
Complexity: ${analyzer.complexity}

DATABASE CHOICE FROM ARCHITECTURE:
Primary: ${architecture.database.primary}
Caching: ${architecture.database.caching}

FUNCTIONAL REQUIREMENTS:
${prd.functional_requirements.map((r, i) => `${i + 1}. ${r}`).join("\n")}

USER STORIES SUMMARY:
- Total Stories: ${userStories.stories.length}
- Epics: ${userStories.epics.map((e) => e.name).join(", ")}

CORE FEATURES:
${analyzer.core_features.map((f, i) => `${i + 1}. ${f}`).join("\n")}

INSTRUCTIONS:
Design a production-ready database schema. Return ONLY valid JSON with the exact structure below.

REQUIRED OUTPUT STRUCTURE:
{
  "database_type": "",
  "tables": [],
  "relationships": [],
  "indexes": [],
  "design_notes": []
}

FIELD DEFINITIONS:

1. database_type (string):
   - The type of database being designed
   - Should match the primary database from architecture
   - Examples: "PostgreSQL", "MySQL", "MongoDB"

2. tables (array of objects):
   - 6-15 tables covering the core data model
   - Each table MUST have:
     * name: Table name in snake_case (e.g., "users", "project_documents")
     * description: 1 sentence describing the table's purpose
     * fields: Array of field objects
   
   - Each field MUST have:
     * name: Field name in snake_case
     * type: Specific SQL type (e.g., "UUID", "VARCHAR(255)", "INTEGER", "TIMESTAMPTZ", "BOOLEAN", "TEXT", "JSONB")
     * constraints: Constraints as comma-separated string (e.g., "PRIMARY KEY", "NOT NULL", "UNIQUE", "FOREIGN KEY REFERENCES table(column)")
   
   - REQUIRED FIELDS FOR EVERY TABLE:
     * id: UUID PRIMARY KEY (or INTEGER PRIMARY KEY AUTO_INCREMENT for MySQL)
     * created_at: TIMESTAMPTZ NOT NULL DEFAULT NOW()
     * updated_at: TIMESTAMPTZ NOT NULL DEFAULT NOW()
   
   - Common patterns:
     * Users table: email, password_hash, name, role
     * Soft deletes: Add deleted_at TIMESTAMPTZ
     * Ownership: Add user_id or owner_id foreign key
     * Status tracking: Add status ENUM or VARCHAR
   
   - Example table:
     {
       "name": "users",
       "description": "Stores user account information and authentication data",
       "fields": [
         { "name": "id", "type": "UUID", "constraints": "PRIMARY KEY DEFAULT gen_random_uuid()" },
         { "name": "email", "type": "VARCHAR(255)", "constraints": "UNIQUE NOT NULL" },
         { "name": "password_hash", "type": "VARCHAR(255)", "constraints": "NOT NULL" },
         { "name": "name", "type": "VARCHAR(128)", "constraints": "NOT NULL" },
         { "name": "role", "type": "VARCHAR(50)", "constraints": "NOT NULL DEFAULT 'user'" },
         { "name": "email_verified", "type": "BOOLEAN", "constraints": "NOT NULL DEFAULT false" },
         { "name": "created_at", "type": "TIMESTAMPTZ", "constraints": "NOT NULL DEFAULT NOW()" },
         { "name": "updated_at", "type": "TIMESTAMPTZ", "constraints": "NOT NULL DEFAULT NOW()" }
       ]
     }

3. relationships (array of strings):
   - 5-12 relationships showing how tables connect
   - MUST use exact format: "table1.column → table2.column (cardinality)"
   - Cardinality options: "1:1", "1:N", "N:M"
   - Always specify foreign key and referenced column explicitly
   - Examples:
     * "projects.user_id → users.id (N:1)"
     * "documents.project_id → projects.id (N:1)"
     * "user_roles.user_id ↔ user_roles.role_id (N:M)"

4. indexes (array of strings):
   - 5-10 indexes for performance optimization
   - MUST use actual SQL INDEX syntax
   - Cover: foreign keys, frequently queried columns, unique constraints, composite indexes
   - Format: "CREATE INDEX idx_name ON table_name(column1, column2)"
   - Examples:
     * "CREATE INDEX idx_projects_user_id ON projects(user_id)"
     * "CREATE INDEX idx_documents_project_type ON documents(project_id, type)"
     * "CREATE UNIQUE INDEX idx_users_email ON users(email)"
     * "CREATE INDEX idx_created_at ON projects(created_at DESC)"

5. design_notes (array of strings):
   - 4-6 important design decisions or considerations
   - Explain normalization choices, denormalization trade-offs, or special patterns
   - Examples:
     * "User authentication supports multiple providers via polymorphic association"
     * "Documents table uses JSONB for flexible metadata storage"
     * "Soft deletes implemented via deleted_at timestamp for audit trail"
     * "Composite index on (project_id, type) optimizes document lookups"

VALIDATION RULES:
✓ database_type must be specified
✓ tables: 6-15 tables
✓ Every table must have: id, created_at, updated_at
✓ All table and field names must be snake_case
✓ Field types must be specific SQL types (no generic "string" or "number")
✓ relationships: 5-12 items in exact format "table.col → table.col (cardinality)"
✓ indexes: 5-10 items in SQL INDEX syntax
✓ design_notes: 4-6 items explaining key decisions
✓ All arrays must have at least 1 item
✓ No markdown formatting inside JSON strings
✓ Return ONLY the JSON object

SCHEMA DESIGN PRINCIPLES:
- Normalize to 3rd normal form (3NF) unless denormalization is justified
- Use UUIDs for distributed systems, INTEGER for simpler apps
- Always index foreign keys
- Add indexes for commonly queried fields
- Use JSONB for flexible/dynamic data (PostgreSQL)
- Consider soft deletes for important entities
- Use ENUM types or VARCHAR with CHECK constraints for status fields
- Ensure referential integrity with foreign key constraints

Begin designing the database schema:`;
  }

  /**
   * Execute the database agent
   */
  async execute(
    aiProvider: AIProvider,
    input: DatabaseInput,
    context?: ProjectContext
  ): Promise<DatabaseOutput> {
    const prompt = this.generatePrompt(input);

    // Call AI provider
    const response = await aiProvider.generate(
      [
        {
          role: "system",
          content:
            "You are a senior database architect with expertise in relational database design, normalization, and performance optimization. You create production-ready database schemas in JSON format.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      {
        model: context?.aiModel,
        temperature: 0.7,
        maxTokens: 3000,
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
  private parseOutput(content: string): DatabaseOutput {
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
        database_type: parsed.database_type || "",
        tables: Array.isArray(parsed.tables) ? parsed.tables : [],
        relationships: Array.isArray(parsed.relationships) ? parsed.relationships : [],
        indexes: Array.isArray(parsed.indexes) ? parsed.indexes : [],
        design_notes: Array.isArray(parsed.design_notes) ? parsed.design_notes : [],
      };
    } catch (error) {
      throw new Error(
        `Failed to parse Database output: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    }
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
