<div align="center">
<a href="https://forgerix.vercel.app/"><img src="apps/web/public/landing/social-preview.jpg" alt="Forgerix / PromptForge project preview" width="900"></a>

# Forgerix

**Turn ideas into structured prompts, project blueprints and technical documents.**

![Next.js](https://img.shields.io/badge/Next.js-000000?style=flat-square&logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Fastify](https://img.shields.io/badge/Fastify-202020?style=flat-square&logo=fastify)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white)

</div>

## At a glance

| Explore | What it does |
| --- | --- |
| **Plan** | Refine prompts and generate structured project documents. |
| **Configure** | Choose between platform models and supported user-provided keys. |
| **Take it with you** | Export to GitHub or download and share project files. |

## Overview

Forgerix is an AI-powered workspace for preparing the instructions and documents needed to turn a software idea into a well-defined project. It brings prompt creation, project planning, reusable templates and provider configuration together rather than requiring users to reconstruct the same context for each AI conversation.

The project was originally developed under the PromptForge name, which remains in internal package identifiers.

## Product capabilities

| Area | Purpose |
| --- | --- |
| Project workspace | Organize project context and generation requests. |
| Prompt generation | Prepare structured instructions for AI-assisted development. |
| Technical documents | Generate and review project blueprints and related documentation. |
| Templates | Reuse common planning and generation formats. |
| Provider configuration | Configure AI providers and personal API credentials where supported. |
| Export and editing | Review generated documents and prepare them for use outside the workspace. |
| Dashboard | Explore project management, settings and analytics interfaces. |

> **Status:** active development. The repository includes a frontend demo using mock data. Full functionality depends on the API, database, Redis, provider configuration and deployment. Billing and collaboration interfaces should not be assumed production-ready.

## Architecture

```mermaid
flowchart LR
  A[Next.js workspace] --> B[Fastify API]
  B --> C[PostgreSQL]
  B --> D[Redis]
  B --> E[Configured AI providers]
  E --> B
  B --> A
```

| Layer | Technology |
| --- | --- |
| Web | Next.js 14, React, TypeScript |
| Motion and graphics | GSAP, Framer Motion, Three.js |
| API | Fastify, TypeScript, Zod |
| Data | PostgreSQL, Drizzle ORM, Redis |
| Validation | ESLint, TypeScript, Vitest, Supertest |
| Monorepo | npm workspaces |

## Repository structure

```text
apps/
  web/             Next.js application
  api/             Fastify API
packages/
  shared/          Shared workspace code
  eslint-config/   Common lint configuration
  tsconfig/        Shared TypeScript configuration
docs/              Technical documentation
Docs/              Additional project documents
scripts/           Development and verification utilities
images/            Brand and reference assets
.github/           CI configuration
```

## Getting started

Use Node.js 24+ and npm 10+, as required by the root package manifest.

```bash
git clone https://github.com/Michealshodipo56/forgerix.git
cd forgerix
npm ci
```

### Frontend development

```bash
npm run dev:web
```

Open http://localhost:3000. See [web demo setup](START_WEB_DEMO.md) for the demo workflow and its limitations.

### Full application

1. Provision PostgreSQL and Redis.
2. Review the [environment template](.env.example) and configure the API and web environment files as required.
3. Configure authentication and an AI provider for real generation.
4. Review the Drizzle schema and initialize the database using the API workspace's database scripts; do not run schema changes against production without reviewing them.
5. Start the applications in separate terminals:

```bash
npm run dev:api
npm run dev:web
```

| Configuration | Purpose |
| --- | --- |
| DATABASE_URL | PostgreSQL connection |
| REDIS_URL | Redis connection |
| JWT_SECRET / COOKIE_SECRET | Server-side authentication configuration |
| SETTINGS_ENCRYPTION_KEY | Sensitive settings protection |
| OPENAI_API_KEY / ANTHROPIC_API_KEY | Server-side AI provider access |
| DEEPSEEK_API_KEY | Optional dedicated server-only direct DeepSeek credential; retains the existing shared provider |
| NEXT_PUBLIC_API_URL | Browser-accessible API origin |
| NEON_AUTH_BASE_URL | Auth service integration when configured |

Keep secret values out of Git and browser bundles. Use the environment template as the reference for additional settings.

## Development checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

The root scripts invoke available workspace checks. Strict `npm run lint` still reports historical lint debt. CI also runs `npm run lint:regressions`, which checks each source file for new ESLint errors without disabling the existing rules; the checked-in baseline records existing errors, not exemptions for new code. CI runs TypeScript, the automated tests, and the production build separately. For deployment validation, the repository also contains a production smoke-test script. Configure its target environment before running it.

## Deployment

The web application and API can be deployed separately. Configure the API origin, CORS, database, Redis, authentication and provider credentials before enabling real generation. Docker Compose development and production configuration files are included; review their settings before deployment.

### Optional DeepSeek platform default

The default is chosen from the authenticated live catalog, never from a stale or invented model ID. If the existing EvoMap credential advertises a supported DeepSeek text model, it becomes the preferred platform selection automatically. Otherwise, the verified EvoMap GLM fallback remains selected; personal and explicitly saved model choices remain unchanged.

To connect a separate direct DeepSeek credential without replacing EvoMap, create or use an existing authorized API key through the [official DeepSeek API console documentation](https://api-docs.deepseek.com/). In the API host's secret environment settings (Render service → Environment), add **DEEPSEEK_API_KEY** with the value supplied privately by the owner. Keep **GENERAL_API_KEY**, **GENERAL_API_PROVIDER**, and **EVOMAP_BASE_URL** unchanged. Do not commit the value or put it in frontend environment variables. The API validates the separate key against DeepSeek's authenticated model catalog at runtime and prefers the advertised text `deepseek-flash` (or a supported advertised alternative) for unselected platform requests. If the key is missing, invalid, or no supported text model is returned, the existing verified fallback remains active; no automatic paid failover is attempted. Actual inference requires an active provider allowance or funding. Verify any other active API host separately before moving traffic back to it.

## Further reading

- [Frontend demo instructions](START_WEB_DEMO.md)
- [Landing reconstruction](docs/landing-reconstruction.md)
- [Accessibility audit](accessibility-audit.md)
- [Environment configuration](.env.example)

## Contributing

Report reproducible issues with the expected and actual behavior. Keep changes focused, run the relevant workspace checks and document new environment variables or migrations. Never include API keys or private user documents in issues.

The root package declares this project unlicensed. Public source visibility does not grant redistribution rights.

---

<div align="center">

Built by [Micheal Shodipo](https://michealshodipo.dev/) ([@Michealshodipo56](https://github.com/Michealshodipo56)).

</div>
