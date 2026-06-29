# PromptForge — Scalability Architecture (1M Users)

## 10. Scalability Design

### Infrastructure Topology

```mermaid
flowchart TB
    subgraph "Global Edge"
        CF["CloudFront CDN"]
        R53["Route 53 DNS"]
        WAF2["AWS WAF"]
    end

    subgraph "Region: us-east-1"
        subgraph "AZ-1"
            ALB1["ALB"]
            API_A1["API x3"]
            WS_A1["WS x2"]
            WORKER_A1["AI Worker x5"]
        end
        subgraph "AZ-2"
            ALB2["ALB"]
            API_A2["API x3"]
            WS_A2["WS x2"]
            WORKER_A2["AI Worker x5"]
        end

        subgraph "Data (Multi-AZ)"
            RDS["RDS PostgreSQL (Multi-AZ)"]
            RDS_R1["Read Replica 1"]
            RDS_R2["Read Replica 2"]
            ELASTICACHE["ElastiCache Redis Cluster (6 nodes)"]
            S3_DATA["S3 (Documents + Exports)"]
            ES_CLUSTER["OpenSearch (3 nodes)"]
        end

        subgraph "Compute"
            ECS["ECS Fargate Cluster"]
            LAMBDA["Lambda (Export PDF, Webhooks)"]
        end

        subgraph "Observability"
            CW["CloudWatch"]
            XRAY["X-Ray"]
            GRAFANA["Grafana Cloud"]
        end
    end

    R53 --> CF --> WAF2 --> ALB1 & ALB2
    ALB1 --> API_A1 & WS_A1
    ALB2 --> API_A2 & WS_A2
    API_A1 & API_A2 --> RDS & ELASTICACHE & S3_DATA
    API_A1 --> RDS_R1
    API_A2 --> RDS_R2
    WORKER_A1 & WORKER_A2 --> ELASTICACHE
    ECS --> API_A1 & API_A2 & WORKER_A1 & WORKER_A2
```

### Horizontal Scaling Strategy

| Component             | Scaling Trigger                 | Min | Max | Scale Unit        |
| --------------------- | ------------------------------- | --- | --- | ----------------- |
| **API Servers**       | CPU > 60% or RPS > 500/instance | 4   | 20  | ECS Fargate tasks |
| **WebSocket Servers** | Connections > 5K/instance       | 2   | 10  | ECS Fargate tasks |
| **AI Workers**        | Queue depth > 50 jobs           | 4   | 40  | ECS Fargate tasks |
| **DB Read Replicas**  | Read IOPS > 10K                 | 2   | 5   | RDS instances     |
| **Redis Cluster**     | Memory > 75%                    | 6   | 12  | ElastiCache nodes |
| **Export Workers**    | Queue depth > 20                | 0   | 10  | Lambda concurrent |

### Caching Architecture

```mermaid
flowchart LR
    REQ["Request"] --> L1["L1: CDN Cache (CloudFront)"]
    L1 -->|Miss| L2["L2: Application Cache (Redis)"]
    L2 -->|Miss| L3["L3: Database Query Cache (PgBouncer)"]
    L3 -->|Miss| L4["L4: PostgreSQL"]
```

| Cache Layer      | What's Cached                                                         | TTL              | Hit Rate Target |
| ---------------- | --------------------------------------------------------------------- | ---------------- | --------------- |
| **L1 CDN**       | Static assets, marketing pages, public examples                       | 24h              | 95%             |
| **L2 Redis**     | User sessions, project metadata, document content, generation results | 1–24h            | 85%             |
| **L3 PgBouncer** | Connection pooling + prepared statement cache                         | Session          | N/A             |
| **L4 PG**        | Materialized views for analytics, hot query results                   | Refresh interval | N/A             |

### Database Scaling

| Scale Point   | Users      | Strategy                                                                      |
| ------------- | ---------- | ----------------------------------------------------------------------------- |
| **0–10K**     | Seed       | Single RDS instance (db.r6g.xlarge), 4 vCPU, 32GB                             |
| **10K–100K**  | Growth     | + 2 read replicas, PgBouncer (600 connections), table partitioning active     |
| **100K–500K** | Scale      | + vertical scale to db.r6g.4xlarge, 3 read replicas, archival pipeline active |
| **500K–1M**   | Enterprise | Evaluate Citus for horizontal sharding, dedicated analytics replica           |

**Connection Management:**

- PgBouncer pool: 600 connections (transaction mode)
- Per API instance: 25 connections
- Per worker: 10 connections
- Per read replica: 200 max connections

### AI Worker Scaling

```mermaid
flowchart TD
    QUEUE["BullMQ Queue"] --> MONITOR["Queue Depth Monitor"]
    MONITOR -->|"depth > 50"| SCALE_UP["Scale Up Workers (+2)"]
    MONITOR -->|"depth < 10 for 5min"| SCALE_DOWN["Scale Down Workers (-1)"]
    MONITOR -->|"depth > 200"| ALERT["Alert + Emergency Scale (x3)"]
    MONITOR -->|"all providers down"| CIRCUIT["Circuit Breaker: Queue Pause"]
```

**Per-Worker Config:**
| Setting | Value |
|---|---|
| Concurrency | 3 jobs simultaneous |
| Memory | 2GB per task |
| Timeout | 120 seconds per document |
| Retry | 3 attempts, exponential backoff (5s, 30s, 120s) |
| Dead letter queue | After 3 failures → manual review |

### Cost Projections

| Users    | Monthly Infra | LLM Costs | Total     |
| -------- | ------------- | --------- | --------- |
| **10K**  | ~$800         | ~$2,500   | ~$3,300   |
| **100K** | ~$4,500       | ~$18,000  | ~$22,500  |
| **500K** | ~$15,000      | ~$65,000  | ~$80,000  |
| **1M**   | ~$35,000      | ~$120,000 | ~$155,000 |

> **Break-even estimate**: ~2,500 Pro subscribers ($19/mo) covers 100K-user infrastructure. At 3% conversion rate, this requires ~83K users.

### Rate Limiting Strategy

| Tier       | API Calls/min | Generations/month | WebSocket Connections |
| ---------- | ------------- | ----------------- | --------------------- |
| Free       | 30            | 3                 | 1                     |
| Pro        | 120           | Unlimited         | 3                     |
| Team       | 300           | Unlimited         | 10 per team           |
| Enterprise | Custom        | Unlimited         | Unlimited             |

Implementation: Redis sliding window counter with `MULTI/EXEC` for atomicity.

### Monitoring & Alerting

| Metric                 | Warning | Critical | Action                             |
| ---------------------- | ------- | -------- | ---------------------------------- |
| API P99 latency        | > 500ms | > 2s     | Scale API instances                |
| Generation queue depth | > 100   | > 500    | Scale AI workers                   |
| Error rate             | > 1%    | > 5%     | Page on-call engineer              |
| DB CPU                 | > 70%   | > 90%    | Add read replica                   |
| Redis memory           | > 75%   | > 90%    | Scale cluster                      |
| LLM provider errors    | > 2%    | > 10%    | Trigger provider failover          |
| Disk I/O (RDS)         | > 80%   | > 95%    | Vertical scale or optimize queries |

### Disaster Recovery

| Component       | Strategy                                 | RPO           | RTO          |
| --------------- | ---------------------------------------- | ------------- | ------------ |
| **PostgreSQL**  | Multi-AZ standby + daily snapshots to S3 | 1 minute      | < 5 minutes  |
| **Redis**       | Multi-AZ replication + hourly snapshots  | 1 hour        | < 2 minutes  |
| **S3**          | Cross-region replication                 | 0 (real-time) | 0            |
| **Application** | Multi-AZ ECS, blue-green deployment      | N/A           | < 1 minute   |
| **DNS**         | Route 53 health checks, failover routing | N/A           | < 60 seconds |

### Security at Scale

| Layer            | Measure                                                                 |
| ---------------- | ----------------------------------------------------------------------- |
| **Network**      | VPC isolation, private subnets for data layer, NAT gateway for outbound |
| **Transit**      | TLS 1.3 everywhere, certificate pinning for LLM APIs                    |
| **Data at rest** | AES-256 encryption (RDS, S3, ElastiCache)                               |
| **Secrets**      | AWS Secrets Manager, rotated every 30 days                              |
| **Access**       | IAM roles (no static keys), least-privilege policies                    |
| **Compliance**   | SOC 2 Type II roadmap, GDPR data residency controls                     |
| **DDoS**         | AWS Shield Standard + WAF rate rules                                    |
