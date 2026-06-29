# PromptForge — Backend Architecture & API Design

## 9. Backend Architecture

### Technology Stack

| Layer          | Technology                                 | Rationale                                          |
| -------------- | ------------------------------------------ | -------------------------------------------------- |
| **Runtime**    | Node.js 22 LTS                             | Async I/O ideal for LLM streaming, large ecosystem |
| **Framework**  | Fastify 5                                  | 2–3x faster than Express, schema-first validation  |
| **Language**   | TypeScript 5.x                             | Shared types with frontend                         |
| **ORM**        | Drizzle ORM                                | Type-safe, SQL-like, excellent migration support   |
| **Validation** | Zod                                        | Shared schemas between API, frontend, and DB       |
| **Auth**       | JWT (access) + HTTP-only cookies (refresh) | Stateless auth with secure refresh                 |
| **Queue**      | BullMQ (Redis-backed)                      | Reliable job processing, retries, priorities       |
| **Logging**    | Pino                                       | Structured JSON logging, Fastify-native            |
| **Monitoring** | OpenTelemetry → Grafana                    | Distributed tracing, metrics, alerting             |
| **Testing**    | Vitest + Supertest                         | Fast unit/integration tests                        |

### Service Architecture

```mermaid
flowchart TB
    subgraph "API Gateway Layer"
        FW["Fastify Server"]
        MW["Middleware Pipeline"]
    end

    subgraph "Service Layer"
        AS["AuthService"]
        PS["ProjectService"]
        DS["DocumentService"]
        GS["GenerationService"]
        ES["ExportService"]
        BS["BillingService"]
        NS["NotificationService"]
    end

    subgraph "Data Access Layer"
        UR["UserRepository"]
        PR["ProjectRepository"]
        DR["DocumentRepository"]
        GR["GenerationRepository"]
        SR["SubscriptionRepository"]
    end

    subgraph "Infrastructure Layer"
        DB["PostgreSQL"]
        CACHE["Redis"]
        STORE["S3"]
        QUEUE["BullMQ"]
        MAIL["SendGrid"]
    end

    FW --> MW --> AS & PS & DS & GS & ES & BS
    AS --> UR --> DB & CACHE
    PS --> PR --> DB
    DS --> DR --> DB & STORE
    GS --> GR --> DB & QUEUE
    BS --> SR --> DB
    NS --> MAIL
```

### Middleware Pipeline

```
Request → Rate Limiter → CORS → Auth (JWT verify) → Role Check → Input Validation → Handler → Response Serialization → Logging
```

| Middleware           | Scope              | Config                                                 |
| -------------------- | ------------------ | ------------------------------------------------------ |
| **Rate Limiter**     | Global             | Free: 30 req/min, Pro: 120 req/min, Enterprise: custom |
| **CORS**             | Global             | Whitelist app domains only                             |
| **Auth**             | Protected routes   | JWT verification, user hydration                       |
| **Role Check**       | Admin routes       | Admin-only endpoints                                   |
| **Input Validation** | All POST/PUT/PATCH | Zod schema validation                                  |
| **Usage Metering**   | Generation routes  | Track and enforce plan limits                          |

### Complete API Specification

#### Authentication

| Method | Endpoint                       | Description              | Auth   |
| ------ | ------------------------------ | ------------------------ | ------ |
| POST   | `/api/v1/auth/register`        | Create account           | Public |
| POST   | `/api/v1/auth/login`           | Email/password login     | Public |
| POST   | `/api/v1/auth/oauth/github`    | GitHub OAuth callback    | Public |
| POST   | `/api/v1/auth/oauth/google`    | Google OAuth callback    | Public |
| POST   | `/api/v1/auth/refresh`         | Refresh access token     | Cookie |
| POST   | `/api/v1/auth/logout`          | Invalidate refresh token | Auth   |
| POST   | `/api/v1/auth/forgot-password` | Send reset email         | Public |
| POST   | `/api/v1/auth/reset-password`  | Reset with token         | Public |
| GET    | `/api/v1/auth/me`              | Get current user         | Auth   |

#### Projects

| Method | Endpoint                         | Description                      | Auth         |
| ------ | -------------------------------- | -------------------------------- | ------------ |
| GET    | `/api/v1/projects`               | List user's projects (paginated) | Auth         |
| POST   | `/api/v1/projects`               | Create new project               | Auth         |
| GET    | `/api/v1/projects/:id`           | Get project details              | Auth (owner) |
| PATCH  | `/api/v1/projects/:id`           | Update project metadata          | Auth (owner) |
| DELETE | `/api/v1/projects/:id`           | Soft delete project              | Auth (owner) |
| POST   | `/api/v1/projects/:id/duplicate` | Clone a project                  | Auth         |

#### Documents

| Method | Endpoint                                          | Description               | Auth         |
| ------ | ------------------------------------------------- | ------------------------- | ------------ |
| GET    | `/api/v1/projects/:id/documents`                  | List all docs for project | Auth (owner) |
| GET    | `/api/v1/projects/:id/documents/:type`            | Get specific document     | Auth (owner) |
| PATCH  | `/api/v1/projects/:id/documents/:type`            | Edit document content     | Auth (owner) |
| GET    | `/api/v1/projects/:id/documents/:type/versions`   | Get version history       | Auth (owner) |
| POST   | `/api/v1/projects/:id/documents/:type/regenerate` | Regenerate single doc     | Auth (owner) |

#### Generation

| Method | Endpoint                         | Description                   | Auth         |
| ------ | -------------------------------- | ----------------------------- | ------------ |
| POST   | `/api/v1/projects/:id/generate`  | Start full generation         | Auth (owner) |
| GET    | `/api/v1/generations/:id`        | Get generation status         | Auth         |
| POST   | `/api/v1/generations/:id/cancel` | Cancel in-progress generation | Auth         |
| GET    | `/api/v1/generations/:id/steps`  | Get step-by-step progress     | Auth         |

#### Export

| Method | Endpoint                       | Description                   | Auth         |
| ------ | ------------------------------ | ----------------------------- | ------------ |
| POST   | `/api/v1/projects/:id/export`  | Export all docs (md/pdf/json) | Auth (owner) |
| GET    | `/api/v1/exports/:id/download` | Download exported file        | Auth         |

#### Billing

| Method | Endpoint                       | Description                    | Auth             |
| ------ | ------------------------------ | ------------------------------ | ---------------- |
| GET    | `/api/v1/billing/subscription` | Get current plan details       | Auth             |
| POST   | `/api/v1/billing/checkout`     | Create Stripe checkout session | Auth             |
| POST   | `/api/v1/billing/portal`       | Open Stripe customer portal    | Auth             |
| GET    | `/api/v1/billing/usage`        | Get current period usage       | Auth             |
| POST   | `/api/v1/webhooks/stripe`      | Stripe webhook handler         | Stripe signature |

### Authentication Flow

```mermaid
sequenceDiagram
    participant C as Client
    participant API as API Server
    participant DB as PostgreSQL
    participant R as Redis

    C->>API: POST /auth/login {email, password}
    API->>DB: Find user by email
    DB-->>API: User record
    API->>API: Verify password (bcrypt)
    API->>R: Store refresh token (7d TTL)
    API-->>C: {accessToken (15min)} + Set-Cookie: refreshToken (httpOnly)

    Note over C,API: Later — access token expired
    C->>API: POST /auth/refresh (cookie)
    API->>R: Validate refresh token
    R-->>API: Valid
    API->>R: Rotate refresh token
    API-->>C: {new accessToken} + Set-Cookie: new refreshToken
```

### Error Handling

All errors follow a consistent schema:

```json
{
  "error": {
    "code": "GENERATION_LIMIT_EXCEEDED",
    "message": "You have reached your monthly generation limit (3/3). Upgrade to Pro for unlimited.",
    "status": 429,
    "details": {
      "current_usage": 3,
      "plan_limit": 3,
      "upgrade_url": "/pricing"
    }
  }
}
```

| Error Code                  | HTTP Status | When                     |
| --------------------------- | ----------- | ------------------------ |
| `VALIDATION_ERROR`          | 400         | Invalid request body     |
| `UNAUTHORIZED`              | 401         | Missing/invalid token    |
| `FORBIDDEN`                 | 403         | Insufficient permissions |
| `NOT_FOUND`                 | 404         | Resource doesn't exist   |
| `GENERATION_LIMIT_EXCEEDED` | 429         | Plan quota exceeded      |
| `RATE_LIMITED`              | 429         | Too many requests        |
| `GENERATION_FAILED`         | 502         | LLM provider error       |
| `SERVICE_UNAVAILABLE`       | 503         | System overload          |

### Background Jobs

| Job Type            | Queue         | Concurrency     | Retry Policy                   |
| ------------------- | ------------- | --------------- | ------------------------------ |
| `full_generation`   | generation    | 10 workers      | 3 retries, exponential backoff |
| `single_doc_regen`  | generation    | 10 workers      | 3 retries                      |
| `export_pdf`        | export        | 5 workers       | 2 retries                      |
| `send_email`        | notifications | 3 workers       | 5 retries                      |
| `usage_aggregation` | analytics     | 1 worker        | 3 retries                      |
| `cleanup_expired`   | maintenance   | 1 worker (cron) | 1 retry                        |
