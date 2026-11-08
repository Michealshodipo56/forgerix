# Agent prompt rules

These files are runtime system prompts, not instructions for someone editing this repository. Product ideas, project memory, and generated upstream documents are passed separately as context.

## Review and delivery documents

| Agent type | Rule document | Stored document type |
| --- | --- | --- |
| `security` | `Security_Review.md` | `security_spec` (retained for existing documents) |
| `scalability` | `Scalability_Analysis.md` | `scalability_analysis` |
| `testing` | `Testing_Strategy.md` | `testing_strategy` |
| `devops` | `DevOps_Pipeline.md` | `devops_pipeline` |

The four specialists use `ReviewDocumentAgent`. Each loads its entire rule file into the system message and receives the available upstream documents, original idea, technology preferences, scale target, and project memory in the user message. They use the same path for full generation and when selected individually. Missing prerequisites do not route these agents through a generic prompt or enable additional documents.

Generation order is Security → Scalability → Testing → DevOps → Roadmap → AI Prompts → Validation, after the existing product/architecture agents. Disabled agents remain disabled. Missing inputs must be identified in the generated document rather than fabricated.

Outputs are complete Markdown documents. Required numbered sections must appear in order, contain content, and end with `Key Inputs for Downstream Planning`. Missing deployed rule files or incomplete outputs fail generation visibly. This enforces the prompt and structural contract; semantic correctness still needs review and cannot be guaranteed solely by a system prompt. No additional critique/model call is added.

## Deployment

The API Dockerfile copies `AgentPrompt` into the runtime image. Other deployment methods must also ship this folder alongside the application at a location found by `load-agent-prompt.ts`.

Before deploying the three new agent types, apply the additive database migration `apps/api/src/db/migrations/0001_add_review_agents.sql` using the deployment's database migration process (or synchronize the schema with the existing `db:push` workflow). It adds enum values for agent execution and document storage; existing values and documents remain valid. The Drizzle migration journal and snapshot are included for migration tooling. This change does not apply the migration to a remote database automatically.

Automatic Docker builds remain manual-only in `.github/workflows/ci.yml` during the current iteration. These generated DevOps/Testing instructions do not re-enable repository automation.

## Editing a rule

Keep required output headings aligned with `REVIEW_DOCUMENT_SECTIONS` in `apps/api/src/services/agents/document-rules.ts`. Change section guidance freely while retaining the output contract. Run the focused review-document, security-agent, and pipeline-selection tests after edits. Tests use a mock AI provider; they do not consume paid generations or GitHub Actions minutes.
