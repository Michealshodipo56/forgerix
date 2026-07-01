# Milestone 14 - Generation Progress Flow

## System Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                        Frontend (Next.js)                       │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌───────────────────┐         ┌────────────────────┐         │
│  │ Generation Page   │         │ GenerationLogs     │         │
│  │                   │         │                    │         │
│  │ - Start button    │         │ - Execution logs   │         │
│  │ - Cancel button   │         │ - Statistics       │         │
│  │ - Tab switcher    │         │ - Performance data │         │
│  └─────────┬─────────┘         └─────────┬──────────┘         │
│            │                              │                     │
│            └──────────┬───────────────────┘                     │
│                       │                                         │
│            ┌──────────▼──────────┐                             │
│            │ GenerationProgress  │                             │
│            │                     │                             │
│            │ - Progress bar      │                             │
│            │ - Agent list        │                             │
│            │ - Status icons      │                             │
│            │ - Live updates      │                             │
│            └──────────┬──────────┘                             │
│                       │                                         │
└───────────────────────┼─────────────────────────────────────────┘
                        │
                        │ HTTP / SSE
                        │
┌───────────────────────▼─────────────────────────────────────────┐
│                      Backend (Fastify)                          │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │              Generation Routes                           │  │
│  │                                                          │  │
│  │  POST   /generation/start                               │  │
│  │  GET    /generation/:id/status                          │  │
│  │  GET    /generation/:id/progress  (SSE)                 │  │
│  │  POST   /generation/:id/cancel                          │  │
│  │  GET    /generation/:id/logs                            │  │
│  │  GET    /generation/:id/agents                          │  │
│  └────────────────────┬─────────────────────────────────────┘  │
│                       │                                         │
│            ┌──────────▼──────────┐                             │
│            │  Pipeline           │                             │
│            │  Orchestrator       │                             │
│            │                     │                             │
│            │ - Job management    │                             │
│            │ - Agent execution   │                             │
│            │ - Progress callbacks│                             │
│            │ - Error handling    │                             │
│            └──────────┬──────────┘                             │
│                       │                                         │
│        ┌──────────────┼──────────────┐                         │
│        │              │               │                         │
│  ┌─────▼─────┐  ┌────▼────┐  ┌──────▼──────┐                 │
│  │ Context   │  │ Queue   │  │  Agent      │                 │
│  │ Builder   │  │ Manager │  │  Scheduler  │                 │
│  └───────────┘  └─────────┘  └─────────────┘                 │
│                       │                                         │
│                       │                                         │
│            ┌──────────▼──────────┐                             │
│            │  Agent Execution    │                             │
│            │  Tracker            │                             │
│            │                     │                             │
│            │ - Status tracking   │                             │
│            │ - Metrics logging   │                             │
│            │ - Token counting    │                             │
│            └──────────┬──────────┘                             │
│                       │                                         │
└───────────────────────┼─────────────────────────────────────────┘
                        │
                        │
┌───────────────────────▼─────────────────────────────────────────┐
│                      Database (PostgreSQL)                      │
├─────────────────────────────────────────────────────────────────┤
│                                                                 │
│  ┌──────────────────┐  ┌─────────────────┐  ┌──────────────┐  │
│  │ generation_jobs  │  │ agent_executions│  │  documents   │  │
│  │                  │  │                 │  │              │  │
│  │ - id             │  │ - id            │  │ - id         │  │
│  │ - project_id     │  │ - job_id        │  │ - project_id │  │
│  │ - status         │  │ - agent_type    │  │ - content    │  │
│  │ - current_agent  │  │ - status        │  │ - type       │  │
│  │ - completed[]    │  │ - tokens_used   │  │              │  │
│  │ - context        │  │ - output        │  │              │  │
│  └──────────────────┘  └─────────────────┘  └──────────────┘  │
│                                                                 │
└─────────────────────────────────────────────────────────────────┘
```

---

## Execution Flow

### 1. Starting Generation

```
User clicks "Generate"
       │
       ▼
POST /generation/start
       │
       ▼
Create Job Record
       │
       ▼
Build Initial Context
       │
       ▼
Queue Job (status: queued)
       │
       ▼
Return Job ID
       │
       ▼
Start Background Execution
       │
       ▼
Update Job (status: running)
```

### 2. Agent Execution Loop

```
Get Next Agent from Scheduler
       │
       ▼
Check Dependencies Met?
       │
   ┌───┴───┐
   NO      YES
   │       │
   │       ▼
   │   Set Current Agent
   │       │
   │       ▼
   │   Create Execution Record
   │       │
   │       ▼
   │   Update Status: running
   │       │
   │       ▼
   │   Call AI Provider
   │       │
   │       ▼
   │   Update Status: generating
   │       │
   │       ▼
   │   Receive AI Response
   │       │
   │       ▼
   │   Update Status: validating
   │       │
   │       ▼
   │   Validate Output
   │       │
   │   ┌───┴───┐
   │   VALID  INVALID
   │   │       │
   │   │       ▼
   │   │   Retry? (< 3 times)
   │   │       │
   │   │   ┌───┴───┐
   │   │   YES     NO
   │   │   │       │
   │   │   │       ▼
   │   │   │   Mark Failed
   │   │   │       │
   │   │   └───────┘
   │   │       │
   │   ▼       │
   │   Update Status: completed
   │   │       │
   │   ▼       ▼
   │   Update Context
   │   │
   └───┴───────▼
   Mark Agent Complete
       │
       ▼
   More Agents?
       │
   ┌───┴───┐
   YES     NO
   │       │
   └───┐   ▼
       │   Update Job: completed
       │
       └──────▶ Loop
```

### 3. Real-time Progress Updates (SSE)

```
Client connects to /generation/:id/progress
       │
       ▼
Server sends current status
       │
       ▼
Orchestrator executes agents
       │
       ├─── Agent started ──────▶ SSE event sent
       │
       ├─── Agent completed ────▶ SSE event sent
       │
       ├─── Progress updated ───▶ SSE event sent
       │
       ├─── Error occurred ─────▶ SSE event sent
       │
       └─── Job completed ──────▶ SSE event sent
                                       │
                                       ▼
                                Close connection
```

### 4. Progress Update Structure

```typescript
{
  jobId: "uuid",
  projectId: "uuid",
  status: "running",
  currentAgent: "architecture",
  completedAgents: ["analyzer", "business_analysis", "prd"],
  failedAgents: [],
  progress: 23,  // percentage
  totalTokens: 15234,
  message: "Starting System Architecture",
  timestamp: "2026-06-30T12:34:56Z"
}
```

---

## Agent Execution States

```
┌─────────┐
│ waiting │ ← Initial state
└────┬────┘
     │
     ▼
┌───────────┐
│ scheduled │ ← Dependencies met
└─────┬─────┘
      │
      ▼
┌─────────┐
│ running │ ← Execution started
└────┬────┘
     │
     ▼
┌────────────┐
│ generating │ ← AI provider called
└──────┬─────┘
       │
       ▼
┌────────────┐
│ validating │ ← Output validation
└──────┬─────┘
       │
   ┌───┴───┐
   │       │
   ▼       ▼
┌──────────┐  ┌────────┐
│completed │  │ failed │
└──────────┘  └────────┘
```

---

## Error Handling Flow

```
Error Occurs
     │
     ▼
Retry Count < 3?
     │
 ┌───┴───┐
YES     NO
 │       │
 ▼       ▼
Wait 2s  Mark Failed
 │       │
 ▼       ▼
Retry   Store Error
 │       │
 │       ▼
 │   Update UI
 │       │
 │       ▼
 │   Continue with
 │   next agent
 │       │
 └───────┘
```

---

## Data Flow

### Context Propagation

```
User Input
    │
    ▼
Initial Context
    │
    ├─── project_id
    ├─── project_name
    ├─── project_description
    ├─── tech_preferences
    ├─── ai_provider
    └─── documents: {}
    │
    ▼
Agent 1 (Analyzer)
    │
    ▼
Context + Analyzer Output
    │
    ├─── documents: {
    │       analyzer: { ... }
    │    }
    │
    ▼
Agent 2 (Business Analysis)
    │
    ▼
Context + Both Outputs
    │
    ├─── documents: {
    │       analyzer: { ... },
    │       business_analysis: { ... }
    │    }
    │
    ▼
... continues for all agents
    │
    ▼
Complete Context with All Documents
```

---

## Component Communication

```
┌────────────────────┐
│  Generation Page   │
└─────────┬──────────┘
          │
          │ jobId
          │
    ┌─────┴─────┐
    │           │
    ▼           ▼
┌─────────┐  ┌──────┐
│Progress │  │ Logs │
└────┬────┘  └───┬──┘
     │           │
     │ SSE       │ HTTP polling
     │           │
     └─────┬─────┘
           │
           ▼
     ┌──────────┐
     │   API    │
     └──────────┘
```

---

## Token Usage Tracking

```
Agent Execution Start
       │
       ▼
Call AI Provider
       │
       ▼
Receive Response with tokens
       │
       ├─── prompt_tokens: 1234
       ├─── completion_tokens: 567
       └─── total_tokens: 1801
       │
       ▼
Store in agent_executions
       │
       ▼
Add to job.total_tokens
       │
       ▼
Update progress with new total
       │
       ▼
Send SSE update to client
       │
       ▼
Display in UI statistics
```

---

## Summary

This flow diagram illustrates the complete journey from user action to final result, showing:

- **Frontend Components** and their interactions
- **Backend Services** and their responsibilities  
- **Database Schema** and storage
- **Real-time Communication** via SSE
- **Error Handling** and retry logic
- **State Management** across the stack
- **Data Flow** through the pipeline

The architecture is designed for:
- ✅ Scalability
- ✅ Reliability
- ✅ Observability
- ✅ Maintainability
