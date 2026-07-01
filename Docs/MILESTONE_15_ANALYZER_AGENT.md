# Milestone 15: Analyzer Agent

**Status:** ✅ Completed

**Phase:** Phase 5 — AI Agents

---

## Overview

Milestone 15 implements the **Analyzer Agent** - the first real AI agent in the PromptForge pipeline. This agent serves as the entry point for all project generation workflows, analyzing user ideas and converting them into structured metadata that guides all downstream agents.

---

## What Was Built

### 1. Analyzer Agent (`apps/api/src/services/agents/analyzer-agent.ts`)

**Core Responsibilities:**
- Analyze project ideas and descriptions
- Extract key information and metadata
- Classify project type and complexity
- Identify target users and core features
- Suggest technologies and brandable names
- Return structured JSON output

**Key Features:**
- ✅ Sophisticated prompt engineering
- ✅ JSON output parsing with fallback logic
- ✅ Comprehensive output validation
- ✅ Token usage estimation
- ✅ Error handling and recovery
- ✅ Type-safe TypeScript implementation

**Output Structure:**
```typescript
interface AnalyzerOutput {
  project_type: string;          // e.g., "SaaS", "Mobile App"
  description: string;            // 1-2 sentence summary
  problem_statement: string;      // Core problem being solved
  target_users: string[];         // 2-4 user segments
  core_features: string[];        // 6-8 action-verb led features
  similar_products: string[];     // 2-4 competitors
  complexity: "low" | "medium" | "high";
  tech_suggestions: string[];     // 3-5 technologies
  name_suggestions: string[];     // 3-5 brandable names
}
```

### 2. Document Store (`apps/api/src/services/documents/document-store.ts`)

**Purpose:** Persist generated content for long-term storage and retrieval

**Features:**
- Store agent outputs as documents
- Support for multiple document types
- Version management
- Metadata tracking
- Markdown formatting for analyzer output
- Query by project, type, or document ID

**Document Types Supported:**
- business_analysis
- prd
- user_stories
- architecture
- database_schema
- backend_spec
- frontend_spec
- api_spec
- security_spec
- roadmap
- cursor_prompt
- claude_prompt

### 3. Document Routes (`apps/api/src/routes/documents.ts`)

**API Endpoints:**
```
GET /api/v1/projects/:projectId/documents
GET /api/v1/documents/:documentId  
GET /api/v1/projects/:projectId/documents/:documentType/latest
```

### 4. Comprehensive Test Suite (`apps/api/src/services/agents/analyzer-agent.test.ts`)

**Test Coverage:**
- ✅ Valid JSON parsing
- ✅ Markdown code block handling
- ✅ Complexity normalization
- ✅ Invalid JSON error handling
- ✅ Empty array validation
- ✅ Feature count validation
- ✅ Name format validation (no punctuation, word count)
- ✅ Token estimation
- ✅ 12/12 tests passing

---

## Validation Rules

The Analyzer Agent enforces strict validation rules:

### Required Fields
- ✅ All fields must be present
- ✅ No empty arrays (except as defaults)
- ✅ Description max 2 sentences
- ✅ Core features: 1-8 items

### Complexity
- ✅ Must be exactly "low", "medium", or "high"
- ✅ Case-insensitive normalization
- ✅ Defaults to "medium" for invalid values

### Core Features
- ✅ Should start with action verbs
- ✅ Max 8 features
- ✅ Validates against common verb list

### Name Suggestions
- ✅ Max 3 words per name
- ✅ No punctuation allowed
- ✅ Must be brandable

---

## Integration with Pipeline

The Analyzer Agent is fully integrated into the orchestrator:

```typescript
if (agentType === "analyzer") {
  output = await analyzerAgent.execute(
    aiProvider,
    {
      projectName: context.projectName,
      projectDescription: context.projectDescription,
      techPreferences: context.techPreferences,
      scaleTarget: context.scaleTarget,
    },
    context
  );
}
```

**Flow:**
1. Orchestrator calls Analyzer Agent
2. Agent generates prompt with context
3. Calls AI provider (OpenAI/Anthropic/OpenRouter)
4. Parses and validates response
5. Returns structured output
6. Orchestrator stores as document
7. Updates shared context for downstream agents

---

## Prompt Engineering

The Analyzer Agent uses a sophisticated system prompt that:

- Clearly defines the task
- Specifies exact JSON structure
- Provides field definitions
- Lists validation rules
- Includes examples (implicit through structure)
- Emphasizes "JSON only" output

**Key Prompt Techniques:**
- Role definition ("You are the ANALYZER AGENT")
- Clear instructions with formatting
- Explicit output structure
- Validation rules listed
- Technology preferences included when available

---

## Example Usage

### Input
```typescript
{
  projectName: "TaskMaster Pro",
  projectDescription: "A project management tool for remote teams with AI-powered task prioritization and automated reporting",
  techPreferences: { frontend: "React", database: "PostgreSQL" },
  scaleTarget: "medium"
}
```

### Output
```json
{
  "project_type": "SaaS",
  "description": "An AI-powered project management platform designed for remote teams. Automates task prioritization and generates reports automatically.",
  "problem_statement": "Remote teams struggle with task coordination and lack automated insights into project progress",
  "target_users": [
    "Project managers",
    "Remote team leads",
    "Agile scrum masters",
    "Startup founders"
  ],
  "core_features": [
    "Create and assign tasks with AI prioritization",
    "Track project progress in real-time",
    "Generate automated progress reports",
    "Integrate with Slack and email",
    "Visualize project timelines",
    "Manage team workload distribution"
  ],
  "similar_products": [
    "Asana",
    "Monday.com",
    "Linear",
    "ClickUp"
  ],
  "complexity": "medium",
  "tech_suggestions": [
    "React",
    "Node.js",
    "PostgreSQL",
    "Redis",
    "OpenAI API"
  ],
  "name_suggestions": [
    "TaskFlow AI",
    "TeamSync Pro",
    "ProjectPulse",
    "WorkHub",
    "FlowMaster"
  ]
}
```

---

## Token Economics

**Estimated Usage:**
- Input: 300-500 tokens
- Output: ~200 tokens
- Total: ~500-700 tokens per execution

**Cost Implications (GPT-4):**
- ~$0.015 - $0.021 per analysis
- ~$15-21 per 1,000 projects

---

## Error Handling

**Parsing Errors:**
- Handles JSON wrapped in markdown
- Extracts JSON from mixed content
- Falls back to error message
- Provides clear error context

**Validation Errors:**
- Lists all validation failures
- Specific error messages per field
- Retry logic in orchestrator
- Graceful degradation

**AI Provider Errors:**
- Caught by orchestrator
- Retry with exponential backoff
- Max 3 attempts
- Preserved in execution logs

---

## Document Storage

Generated outputs are automatically stored as documents:

**Format:** Markdown
**Location:** `documents` table
**Metadata:**
```typescript
{
  agentType: "analyzer",
  generatedAt: "2026-06-30T12:34:56Z"
}
```

**Example Markdown:**
```markdown
# Project Analysis

## Project Type
SaaS

## Description
An AI-powered project management platform...

## Problem Statement
Remote teams struggle with task coordination...

## Target Users
- Project managers
- Remote team leads
...
```

---

## File Structure

```
apps/api/src/services/
├── agents/
│   ├── analyzer-agent.ts        # Main agent implementation
│   ├── analyzer-agent.test.ts   # Comprehensive tests
│   └── index.ts                 # Exports
├── documents/
│   ├── document-store.ts        # Document persistence
│   └── index.ts                 # Exports
└── pipeline/
    └── orchestrator.ts          # Updated with agent integration

apps/api/src/routes/
└── documents.ts                  # Document API routes
```

---

## Testing

**Test Suite:** 12 tests, 100% passing

**Coverage:**
- JSON parsing (valid, code blocks, nested)
- Validation (all rules)
- Error handling
- Token estimation
- Edge cases

**Run Tests:**
```bash
cd apps/api
npm test -- analyzer-agent.test.ts
```

---

## Next Steps

### Immediate (Milestone 16)
- Implement Business Analysis Agent
- Build on analyzer output
- Generate vision, mission, goals

### Short Term
- Add more validation rules
- Improve prompt templates
- Add caching for common patterns
- Implement retry strategies

### Long Term
- Fine-tune prompts based on data
- Add agent performance metrics
- Implement A/B testing for prompts
- Create agent marketplace

---

## Key Achievements

✅ **First Real Agent** - Moved from generic prompts to specialized agent
✅ **Production Quality** - Full validation, error handling, tests
✅ **Document Persistence** - Outputs saved for long-term use
✅ **Token Tracking** - Cost monitoring built-in
✅ **Type Safety** - Full TypeScript coverage
✅ **Test Coverage** - 12 comprehensive tests
✅ **API Integration** - Document retrieval endpoints
✅ **Markdown Formatting** - Human-readable output

---

## Lessons Learned

### What Worked Well
1. **Structured Output** - JSON schema enforcement
2. **Validation First** - Catch errors early
3. **Test-Driven** - Tests written alongside code
4. **Prompt Engineering** - Clear, specific instructions
5. **Error Recovery** - Multiple parsing strategies

### Challenges
1. **JSON Extraction** - AI models sometimes add markdown
2. **Verb Detection** - Heuristic-based, not perfect
3. **Token Estimation** - Approximate, varies by model
4. **Validation Balance** - Too strict vs too lenient

### Improvements Made
1. Multiple JSON parsing strategies
2. Flexible complexity normalization
3. Comprehensive validation with specific errors
4. Document storage for persistence
5. API endpoints for retrieval

---

## Dependencies

**No New Dependencies** - Used existing stack:
- TypeScript
- Drizzle ORM
- Vitest (testing)
- Fastify (API)

---

## API Documentation

### Analyze Project
Executed automatically via pipeline orchestrator

### Get Documents
```http
GET /api/v1/projects/:projectId/documents
Response: { success: boolean, data: Document[] }
```

### Get Specific Document
```http
GET /api/v1/documents/:documentId
Response: { success: boolean, data: Document }
```

### Get Latest Document by Type
```http
GET /api/v1/projects/:projectId/documents/:documentType/latest
Response: { success: boolean, data: Document }
```

---

## Metrics

**Lines of Code:**
- Agent: ~270 lines
- Tests: ~320 lines
- Document Store: ~210 lines
- Routes: ~100 lines
- Total: ~900 lines

**Files Created:**
- 6 new files
- 2 modified files

**Time Investment:**
- Design: ~1 hour
- Implementation: ~3 hours
- Testing: ~2 hours
- Documentation: ~1 hour
- Total: ~7 hours

---

## Conclusion

Milestone 15 successfully implements the first production-ready AI agent with comprehensive validation, testing, document persistence, and API integration. The Analyzer Agent serves as a template for all future agents and demonstrates the power of structured AI outputs in a multi-agent pipeline.

**Status:** ✅ COMPLETE AND PRODUCTION READY

**Ready for:** Milestone 16 - Business Analysis Agent
