# PromptForge — System Architecture & AI Workflow

## 5. Complete System Architecture

### High-Level Topology

```mermaid
graph TB
    subgraph "Client Layer"
        WEB["Web App (Next.js)"]
        MOB["Mobile PWA"]
    end

    subgraph "Edge Layer"
        CDN["CDN (CloudFront)"]
        WAF["WAF + Rate Limiter"]
    end

    subgraph "API Layer"
        LB["Load Balancer (ALB)"]
        API1["API Server 1"]
        API2["API Server 2"]
        API3["API Server N"]
        WS["WebSocket Server"]
    end

    subgraph "Service Layer"
        AUTH["Auth Service"]
        GEN["Generation Orchestrator"]
        DOC["Document Service"]
        EXPORT["Export Service"]
        BILLING["Billing Service"]
        NOTIFY["Notification Service"]
    end

    subgraph "AI Layer"
        QUEUE["Generation Queue (BullMQ)"]
        W1["AI Worker 1"]
        W2["AI Worker 2"]
        W3["AI Worker N"]
        VALID["Validation Engine"]
        CONSIST["Consistency Checker"]
    end

    subgraph "Data Layer"
        PG["PostgreSQL (Primary)"]
        PG_R["PostgreSQL (Read Replica)"]
        REDIS["Redis Cluster"]
        S3["Object Storage (S3)"]
        ES["Elasticsearch"]
    end

    subgraph "External LLM Providers"
        OAI["OpenAI API"]
        ANT["Anthropic API"]
        OSS["Self-hosted (Fallback)"]
    end

    WEB --> CDN --> WAF --> LB
    MOB --> CDN
    LB --> API1 & API2 & API3
    LB --> WS
    API1 --> AUTH & GEN & DOC & EXPORT & BILLING
    GEN --> QUEUE
    QUEUE --> W1 & W2 & W3
    W1 --> OAI & ANT & OSS
    W1 --> VALID --> CONSIST
    AUTH --> PG & REDIS
    DOC --> PG & S3
    GEN --> REDIS
    API1 --> PG_R
    DOC --> ES
```

### Component Responsibilities

| Component                   | Technology                   | Purpose                                                  |
| --------------------------- | ---------------------------- | -------------------------------------------------------- |
| **Web App**                 | Next.js 15 (App Router)      | SSR/SSG frontend, SEO-optimized landing pages            |
| **API Gateway**             | Node.js + Fastify            | REST API, auth middleware, rate limiting                 |
| **WebSocket Server**        | Socket.io on Fastify         | Real-time generation progress streaming                  |
| **Generation Orchestrator** | Node.js service              | Manages generation pipeline, queuing, retries            |
| **AI Workers**              | Node.js (isolated processes) | Execute LLM calls, run in parallel per document          |
| **Validation Engine**       | Node.js                      | Schema validation, content quality scoring               |
| **Consistency Checker**     | Node.js                      | Cross-document reference alignment                       |
| **Auth Service**            | Node.js + Passport.js        | JWT tokens, OAuth, session management                    |
| **Document Service**        | Node.js                      | CRUD for projects/documents, versioning                  |
| **Export Service**          | Node.js + Puppeteer          | PDF generation, Markdown/JSON packaging                  |
| **Billing Service**         | Stripe SDK                   | Subscription management, usage metering                  |
| **PostgreSQL**              | v16                          | Primary data store — users, projects, documents          |
| **Redis Cluster**           | v7                           | Session cache, generation cache, rate limiting, pub/sub  |
| **S3**                      | AWS S3 / MinIO               | Exported files, generated assets, large document storage |
| **Elasticsearch**           | v8                           | Full-text search across projects and documents           |
| **BullMQ**                  | Redis-backed                 | Job queue for async AI generation pipeline               |

---

## 6. AI Workflow Design

### Generation Pipeline (Core Innovation)

```mermaid
flowchart TD
    A["User Input: Project Description"] --> B["Input Enrichment"]
    B --> C["Context Builder"]
    C --> D{"Parallel Generation"}

    D --> D1["Stage 1: PRD Generator"]
    D --> D2["Stage 1: User Stories Generator"]

    D1 --> E["Stage 2: Architecture Generator"]
    D1 --> F["Stage 2: Security Plan Generator"]
    D2 --> E

    E --> G["Stage 3: DB Schema Generator"]
    E --> H["Stage 3: API Design Generator"]
    E --> I["Stage 3: Design System Generator"]

    G --> J["Stage 4: Dev Roadmap Generator"]
    H --> J
    I --> J
    F --> J

    J --> K["Stage 5: AI Prompts Generator"]

    K --> L["Cross-Document Consistency Check"]
    L --> M{"Consistent?"}
    M -->|No| N["Targeted Regeneration"]
    N --> L
    M -->|Yes| O["Quality Score Assessment"]
    O --> P{"Score >= 7/10?"}
    P -->|No| Q["Refinement Pass"]
    Q --> O
    P -->|Yes| R["Final Output Package"]
```

### Stage Dependency Graph

The documents are generated in a **directed acyclic graph (DAG)**, not sequentially. This ensures each document has the context it needs while maximizing parallelism.

```
Stage 1 (Parallel):    PRD ──────────────┐    User Stories ────┐
                                         │                     │
Stage 2 (Depends on 1): Architecture ────┤    Security Plan ──┐│
                                         │                    ││
Stage 3 (Depends on 2): DB Schema ───┐   API Design ───┐  Design System
                                     │                 │     │
Stage 4 (Depends on 3): ──── Development Roadmap ──────┘─────┘
                                         │
Stage 5 (Depends on 4): ──── AI Implementation Prompts
```

### AI Prompt Architecture

Each generator uses a **3-layer prompt**:

| Layer              | Purpose                           | Example                                                                  |
| ------------------ | --------------------------------- | ------------------------------------------------------------------------ |
| **System Prompt**  | Role + format constraints         | "You are a senior solutions architect. Output valid Mermaid diagrams..." |
| **Context Prompt** | Upstream document summaries       | PRD summary injected into Architecture prompt                            |
| **User Prompt**    | Project description + preferences | "Build a marketplace for vintage cameras, React + Go, 10K users..."      |

### Multi-Provider LLM Strategy

```mermaid
flowchart LR
    REQ["Generation Request"] --> ROUTER["LLM Router"]
    ROUTER --> |"Primary"| OAI["OpenAI GPT-4o"]
    ROUTER --> |"Fallback 1"| ANT["Claude 3.5 Sonnet"]
    ROUTER --> |"Fallback 2"| OSS["Llama 3 (Self-hosted)"]
    ROUTER --> |"Budget mode"| MINI["GPT-4o-mini / Haiku"]

    OAI --> NORM["Response Normalizer"]
    ANT --> NORM
    OSS --> NORM
    MINI --> NORM
```

| Provider          | Use Case                        | Cost (est. per full generation) |
| ----------------- | ------------------------------- | ------------------------------- |
| GPT-4o            | Primary — highest quality       | ~$0.35–0.60                     |
| Claude 3.5 Sonnet | Fallback + long-context docs    | ~$0.25–0.45                     |
| GPT-4o-mini       | Draft mode, free tier           | ~$0.04–0.08                     |
| Llama 3 (70B)     | Ultimate fallback, privacy mode | Infrastructure cost only        |

### Cross-Document Consistency Engine

After all documents are generated, a dedicated **consistency checker** validates:

| Check                 | Example                                        |
| --------------------- | ---------------------------------------------- |
| **Entity alignment**  | DB schema entities match API resource names    |
| **Feature coverage**  | Every PRD feature has ≥1 user story            |
| **API completeness**  | Every DB entity has CRUD endpoints             |
| **Security coverage** | Every API endpoint referenced in security plan |
| **Roadmap accuracy**  | Roadmap phases cover all PRD features          |
| **Prompt alignment**  | AI prompts reference correct API/schema names  |

### Caching Strategy

| Cache Level                | TTL                      | Purpose                                              |
| -------------------------- | ------------------------ | ---------------------------------------------------- |
| **Input hash cache**       | 24h                      | Identical project descriptions return cached results |
| **Partial document cache** | 1h                       | Resume interrupted generations                       |
| **Template cache**         | ∞ (invalidate on update) | Common project patterns (e.g., "e-commerce app")     |
| **LLM response cache**     | 7d                       | Identical prompt+model combinations                  |

### Generation Performance Targets

| Metric                       | Target                        |
| ---------------------------- | ----------------------------- |
| Full 9-document generation   | < 90 seconds                  |
| Single document regeneration | < 15 seconds                  |
| Progress updates to client   | Every 2 seconds via WebSocket |
| Generation success rate      | > 99.5%                       |
| Consistency score threshold  | ≥ 7/10 before delivery        |
