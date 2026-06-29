# PromptForge — Database Architecture

## 7. Database Architecture

### Data Model Overview

```mermaid
erDiagram
    USERS ||--o{ PROJECTS : owns
    USERS ||--o{ SUBSCRIPTIONS : has
    USERS ||--o{ API_KEYS : manages
    USERS }o--o{ TEAMS : belongs_to
    TEAMS ||--o{ TEAM_MEMBERS : contains
    TEAMS ||--o{ PROJECTS : owns
    PROJECTS ||--o{ DOCUMENTS : contains
    PROJECTS ||--o{ GENERATIONS : tracks
    DOCUMENTS ||--o{ DOCUMENT_VERSIONS : versions
    GENERATIONS ||--o{ GENERATION_STEPS : logs
    SUBSCRIPTIONS ||--o{ USAGE_METRICS : records
    TEMPLATES ||--o{ PROJECTS : based_on
```

### Core Tables

#### `users`

| Column           | Type                            | Constraints                   |
| ---------------- | ------------------------------- | ----------------------------- |
| id               | UUID                            | PK, DEFAULT gen_random_uuid() |
| email            | VARCHAR(255)                    | UNIQUE, NOT NULL              |
| password_hash    | VARCHAR(255)                    | NULLABLE (OAuth users)        |
| name             | VARCHAR(128)                    | NOT NULL                      |
| avatar_url       | TEXT                            | NULLABLE                      |
| auth_provider    | ENUM('email','github','google') | NOT NULL                      |
| auth_provider_id | VARCHAR(255)                    | NULLABLE                      |
| role             | ENUM('user','admin')            | DEFAULT 'user'                |
| email_verified   | BOOLEAN                         | DEFAULT false                 |
| created_at       | TIMESTAMPTZ                     | DEFAULT NOW()                 |
| updated_at       | TIMESTAMPTZ                     | DEFAULT NOW()                 |
| last_login_at    | TIMESTAMPTZ                     | NULLABLE                      |

#### `projects`

| Column           | Type                                            | Constraints             |
| ---------------- | ----------------------------------------------- | ----------------------- |
| id               | UUID                                            | PK                      |
| user_id          | UUID                                            | FK → users.id, NULLABLE |
| team_id          | UUID                                            | FK → teams.id, NULLABLE |
| title            | VARCHAR(256)                                    | NOT NULL                |
| description      | TEXT                                            | NOT NULL                |
| tech_preferences | JSONB                                           | DEFAULT '{}'            |
| scale_target     | ENUM('small','medium','large','enterprise')     | DEFAULT 'medium'        |
| status           | ENUM('draft','generating','completed','failed') | DEFAULT 'draft'         |
| generation_count | INTEGER                                         | DEFAULT 0               |
| is_public        | BOOLEAN                                         | DEFAULT false           |
| created_at       | TIMESTAMPTZ                                     | DEFAULT NOW()           |
| updated_at       | TIMESTAMPTZ                                     | DEFAULT NOW()           |

#### `documents`

| Column                            | Type                                                                                        | Constraints                        |
| --------------------------------- | ------------------------------------------------------------------------------------------- | ---------------------------------- |
| id                                | UUID                                                                                        | PK                                 |
| project_id                        | UUID                                                                                        | FK → projects.id ON DELETE CASCADE |
| type                              | ENUM('prd','architecture','schema','api','stories','security','design','roadmap','prompts') | NOT NULL                           |
| title                             | VARCHAR(256)                                                                                | NOT NULL                           |
| content                           | TEXT                                                                                        | NOT NULL                           |
| content_format                    | ENUM('markdown','json','mermaid')                                                           | DEFAULT 'markdown'                 |
| quality_score                     | DECIMAL(3,1)                                                                                | NULLABLE (0.0–10.0)                |
| version                           | INTEGER                                                                                     | DEFAULT 1                          |
| word_count                        | INTEGER                                                                                     | DEFAULT 0                          |
| metadata                          | JSONB                                                                                       | DEFAULT '{}'                       |
| created_at                        | TIMESTAMPTZ                                                                                 | DEFAULT NOW()                      |
| updated_at                        | TIMESTAMPTZ                                                                                 | DEFAULT NOW()                      |
| UNIQUE(project_id, type, version) |

#### `document_versions`

| Column             | Type              | Constraints                         |
| ------------------ | ----------------- | ----------------------------------- |
| id                 | UUID              | PK                                  |
| document_id        | UUID              | FK → documents.id ON DELETE CASCADE |
| version            | INTEGER           | NOT NULL                            |
| content            | TEXT              | NOT NULL                            |
| diff_from_previous | TEXT              | NULLABLE                            |
| created_by         | ENUM('ai','user') | NOT NULL                            |
| created_at         | TIMESTAMPTZ       | DEFAULT NOW()                       |

#### `generations`

| Column            | Type                                                         | Constraints      |
| ----------------- | ------------------------------------------------------------ | ---------------- |
| id                | UUID                                                         | PK               |
| project_id        | UUID                                                         | FK → projects.id |
| user_id           | UUID                                                         | FK → users.id    |
| status            | ENUM('queued','processing','completed','failed','cancelled') | NOT NULL         |
| total_tokens_used | INTEGER                                                      | DEFAULT 0        |
| total_cost_cents  | INTEGER                                                      | DEFAULT 0        |
| llm_provider      | VARCHAR(50)                                                  | NOT NULL         |
| llm_model         | VARCHAR(100)                                                 | NOT NULL         |
| duration_ms       | INTEGER                                                      | NULLABLE         |
| error_message     | TEXT                                                         | NULLABLE         |
| started_at        | TIMESTAMPTZ                                                  | NULLABLE         |
| completed_at      | TIMESTAMPTZ                                                  | NULLABLE         |
| created_at        | TIMESTAMPTZ                                                  | DEFAULT NOW()    |

#### `generation_steps`

| Column        | Type                                           | Constraints                           |
| ------------- | ---------------------------------------------- | ------------------------------------- |
| id            | UUID                                           | PK                                    |
| generation_id | UUID                                           | FK → generations.id ON DELETE CASCADE |
| document_type | ENUM (same as documents.type)                  | NOT NULL                              |
| stage         | INTEGER                                        | NOT NULL (1–5)                        |
| status        | ENUM('pending','running','completed','failed') | NOT NULL                              |
| tokens_used   | INTEGER                                        | DEFAULT 0                             |
| duration_ms   | INTEGER                                        | NULLABLE                              |
| retry_count   | INTEGER                                        | DEFAULT 0                             |
| error_message | TEXT                                           | NULLABLE                              |
| created_at    | TIMESTAMPTZ                                    | DEFAULT NOW()                         |

#### `subscriptions`

| Column                 | Type                                             | Constraints   |
| ---------------------- | ------------------------------------------------ | ------------- |
| id                     | UUID                                             | PK            |
| user_id                | UUID                                             | FK → users.id |
| plan                   | ENUM('free','pro','team','enterprise')           | NOT NULL      |
| stripe_subscription_id | VARCHAR(255)                                     | NULLABLE      |
| stripe_customer_id     | VARCHAR(255)                                     | NULLABLE      |
| status                 | ENUM('active','past_due','cancelled','trialing') | NOT NULL      |
| current_period_start   | TIMESTAMPTZ                                      | NOT NULL      |
| current_period_end     | TIMESTAMPTZ                                      | NOT NULL      |
| created_at             | TIMESTAMPTZ                                      | DEFAULT NOW() |

#### `usage_metrics`

| Column                        | Type    | Constraints           |
| ----------------------------- | ------- | --------------------- |
| id                            | UUID    | PK                    |
| user_id                       | UUID    | FK → users.id         |
| subscription_id               | UUID    | FK → subscriptions.id |
| period_start                  | DATE    | NOT NULL              |
| projects_created              | INTEGER | DEFAULT 0             |
| generations_used              | INTEGER | DEFAULT 0             |
| tokens_consumed               | BIGINT  | DEFAULT 0             |
| exports_count                 | INTEGER | DEFAULT 0             |
| UNIQUE(user_id, period_start) |

#### `teams` & `team_members`

**teams:**
| Column | Type | Constraints |
|---|---|---|
| id | UUID | PK |
| name | VARCHAR(128) | NOT NULL |
| owner_id | UUID | FK → users.id |
| created_at | TIMESTAMPTZ | DEFAULT NOW() |

**team_members:**
| Column | Type | Constraints |
|---|---|---|
| team_id | UUID | FK → teams.id |
| user_id | UUID | FK → users.id |
| role | ENUM('owner','admin','member','viewer') | NOT NULL |
| joined_at | TIMESTAMPTZ | DEFAULT NOW() |
| PK(team_id, user_id) |

### Indexing Strategy

| Index                          | Table         | Type             | Purpose                             |
| ------------------------------ | ------------- | ---------------- | ----------------------------------- |
| `idx_projects_user_id`         | projects      | B-tree           | User's project dashboard            |
| `idx_projects_team_id`         | projects      | B-tree           | Team project listing                |
| `idx_projects_status`          | projects      | B-tree           | Filter by generation status         |
| `idx_documents_project_type`   | documents     | Composite B-tree | Fetch specific doc type for project |
| `idx_generations_user_created` | generations   | Composite B-tree | User's generation history           |
| `idx_generations_status`       | generations   | B-tree           | Queue processing queries            |
| `idx_usage_user_period`        | usage_metrics | Composite UNIQUE | Monthly usage lookups               |
| `idx_users_email`              | users         | UNIQUE B-tree    | Login lookups                       |
| `idx_users_auth_provider`      | users         | Composite B-tree | OAuth lookups                       |

### Partitioning Strategy

| Table              | Partition Key  | Strategy                   |
| ------------------ | -------------- | -------------------------- |
| `generations`      | `created_at`   | Monthly range partitioning |
| `generation_steps` | `created_at`   | Monthly range partitioning |
| `usage_metrics`    | `period_start` | Monthly range partitioning |

### Data Retention Policy

| Data Type         | Retention          | Action                         |
| ----------------- | ------------------ | ------------------------------ |
| Active projects   | Indefinite         | N/A                            |
| Generation logs   | 90 days            | Archive to S3, delete from PG  |
| Document versions | 30 versions max    | Oldest pruned per document     |
| Usage metrics     | 24 months          | Aggregate older data           |
| Deleted projects  | 30-day soft delete | Hard delete after grace period |
