# 09_USER_FLOWS.md

**Project:** PromptForge

**Version:** 1.0.0

**Status:** Draft

**Owner:** Micheal

---

# Overview

This document defines the complete user journeys for PromptForge.

The purpose of these flows is to ensure:

- Consistent navigation
- Predictable user experience
- Clear AI workflow
- Reduced user friction
- Logical page transitions

Every screen in PromptForge should exist because it supports one or more user flows.

---

# Primary User Journey

The core experience of PromptForge is transforming an idea into a complete software blueprint.

```text
Landing Page
      │
      ▼
Sign Up / Login
      │
      ▼
Dashboard
      │
      ▼
Create Project
      │
      ▼
Describe Project Idea
      │
      ▼
AI Analysis
      │
      ▼
Review Analysis
      │
      ▼
Generate Blueprint
      │
      ▼
Workspace
      │
      ├── Business Analysis
      ├── PRD
      ├── User Stories
      ├── System Architecture
      ├── Frontend Architecture
      ├── Backend Architecture
      ├── Database Design
      ├── API Specification
      ├── Design System
      ├── Security Plan
      ├── Roadmap
      └── AI Coding Prompts
      │
      ▼
Export / Share
```

---

# Flow 1 — New User

### Goal

Allow first-time users to create an account and generate their first project.

```text
Landing

↓

Sign Up

↓

Verify Account

↓

Dashboard

↓

Empty State

↓

Create First Project

↓

Describe Idea

↓

Generate Blueprint

↓

Workspace
```

Expected completion time:

Less than 5 minutes.

---

# Flow 2 — Returning User

```text
Login

↓

Dashboard

↓

Recent Projects

↓

Open Project

↓

Continue Working

↓

Regenerate Documents

↓

Export
```

---

# Flow 3 — Create Project

```text
Dashboard

↓

New Project Button

↓

Project Name

↓

Project Description (Optional)

↓

Idea Input

↓

Submit

↓

AI Analysis Starts
```

Validation

- Project name required.
- Idea required.
- Loading indicator displayed.

---

# Flow 4 — AI Generation Pipeline

This is the most important flow in PromptForge.

```text
User Idea

↓

Analyzer Agent

↓

Business Analysis Agent

↓

PRD Agent

↓

User Stories Agent

↓

Architecture Agent

↓

Database Agent

↓

Backend Agent

↓

Frontend Agent

↓

API Agent

↓

Security Agent

↓

Roadmap Agent

↓

Prompt Generator Agent

↓

Validation Agent

↓

Workspace
```

Each agent should:

- Receive shared context.
- Produce structured output.
- Validate its output.
- Pass context to the next agent.

---

# Flow 5 — Workspace Navigation

```text
Workspace

├── Overview
├── Business Analysis
├── PRD
├── User Stories
├── Architecture
├── Database
├── Backend
├── Frontend
├── API
├── Security
├── Roadmap
├── AI Prompts
└── Export
```

Navigation should preserve the user's position and unsaved edits.

---

# Flow 6 — Regenerate a Document

Users should not regenerate the entire project.

```text
Workspace

↓

Select Document

↓

Regenerate

↓

Choose AI Model

↓

Generate

↓

Compare Versions

↓

Accept

↓

Save
```

---

# Flow 7 — Edit Generated Content

```text
Workspace

↓

Open Document

↓

Edit

↓

Auto Save

↓

Version Created

↓

Continue Editing
```

Requirements

- Automatic saving.
- Undo support.
- Version history.

---

# Flow 8 — Version History

```text
Workspace

↓

History

↓

Select Version

↓

View Differences

↓

Restore

↓

Current Version Updated
```

---

# Flow 9 — Export

```text
Workspace

↓

Export

↓

Choose Format

├── Markdown
├── PDF
├── JSON

↓

Generate

↓

Download
```

Future formats

- DOCX
- Notion
- GitHub Repository
- Jira
- Linear

---

# Flow 10 — Search

```text
Dashboard

↓

Search

↓

Results

↓

Open Project
```

Search should support

- Project name
- Tags
- Date
- Recently modified

---

# Flow 11 — Settings

```text
Profile

↓

Settings

├── Profile
├── AI Providers
├── API Keys
├── Appearance
├── Notifications
├── Billing
└── Security
```

---

# Flow 12 — Error Recovery

If AI generation fails

```text
Generation

↓

Failure

↓

Show Error

↓

Retry

↓

Continue

OR

Cancel
```

Errors should always include:

- Cause (if known)
- Retry option
- Contact support (if unrecoverable)

---

# AI Progress Flow

Users should always know what PromptForge is doing.

```text
Analyzing Idea

↓

Generating Business Analysis

↓

Writing PRD

↓

Designing Architecture

↓

Creating Database

↓

Planning Backend

↓

Planning Frontend

↓

Generating APIs

↓

Building Design System

↓

Creating Roadmap

↓

Generating AI Prompts

↓

Validating Outputs

↓

Complete
```

Each stage should display:

- Current task
- Progress percentage
- Estimated time remaining
- Ability to cancel generation

---

# Empty States

Examples

## Dashboard

"No projects yet."

Action:

Create Project

---

## Workspace

"No document generated."

Action:

Generate

---

## Search

"No matching projects."

Action:

Clear filters

---

# Mobile User Flow

```text
Login

↓

Dashboard

↓

Projects

↓

Workspace

↓

View Documents

↓

Export
```

Generation and editing should remain usable on smaller screens.

---

# Future Flows

These are planned beyond the MVP.

- Team collaboration
- Invite members
- Comment on documents
- Assign reviewers
- AI document review
- AI architecture critique
- Sprint planning
- GitHub synchronization
- CI/CD generation
- Plugin installation
- Marketplace browsing
- Custom AI agents

---

# UX Principles

PromptForge should always feel:

- Fast
- Predictable
- Transparent
- Professional
- Developer-first

The user should never wonder:

- What is happening?
- What happens next?
- Where a document is located?
- Whether work has been saved?

Every interaction should provide immediate feedback and maintain a clear sense of progress.
