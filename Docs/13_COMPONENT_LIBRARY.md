# 13_COMPONENT_LIBRARY.md

**Project:** PromptForge

**Version:** 1.0.0

**Status:** Draft

**Owner:** Micheal

---

# Overview

The Component Library defines every reusable UI component used throughout PromptForge.

Each component has:

- A single responsibility
- Consistent behavior
- Defined states
- Accessibility requirements
- Responsive behavior
- Animation guidelines

No page should introduce custom UI components unless they are first added to this library.

---

# Component Categories

## Foundation

- Button
- Icon
- Typography
- Divider
- Badge
- Avatar
- Chip
- Tooltip
- Spinner
- Skeleton

---

## Forms

- Text Input
- Password Input
- Search Input
- Textarea
- Select
- Multi Select
- Checkbox
- Radio
- Switch
- Date Picker
- File Upload
- Prompt Editor

---

## Navigation

- Navbar
- Sidebar
- Breadcrumb
- Tabs
- Pagination
- Stepper
- Command Palette

---

## Data Display

- Card
- Table
- Timeline
- Tree View
- Code Block
- JSON Viewer
- Markdown Viewer
- Metrics Card
- Progress Timeline

---

## Feedback

- Toast
- Alert
- Modal
- Drawer
- Loading Overlay
- Empty State
- Error State
- Confirmation Dialog

---

## AI Components

- AI Generation Timeline
- Agent Status Card
- Generation Progress
- Prompt Preview
- Document Status
- Version Timeline
- Validation Report
- Token Usage Card
- AI Provider Selector

---

# Button

## Purpose

Trigger user actions.

---

## Variants

- Primary
- Secondary
- Outline
- Ghost
- Destructive
- Success

---

## Sizes

- Small
- Medium
- Large

---

## States

- Default
- Hover
- Focus
- Active
- Loading
- Disabled

---

## Accessibility

- Keyboard accessible
- Focus visible
- Screen reader label
- Loading announced

---

# Text Input

## Purpose

Collect single-line text.

---

## Features

- Label
- Placeholder
- Helper text
- Error message
- Character counter
- Prefix
- Suffix

---

## States

- Empty
- Focused
- Filled
- Disabled
- Error
- Success

---

# Prompt Editor

## Purpose

Primary workspace for entering project ideas.

---

## Features

- Multi-line editing
- Syntax highlighting (future)
- Markdown support
- Auto save
- Character count
- AI suggestions
- Expand to fullscreen

---

## Validation

- Minimum length
- Maximum length
- Unsupported content detection

---

# Card

## Purpose

Display grouped information.

---

## Variants

- Standard
- Interactive
- Selectable
- Expandable
- Loading

---

## Sections

- Header
- Body
- Footer
- Actions

---

# AI Generation Timeline

## Purpose

Visualize the progress of AI document generation.

---

## Displays

- Current stage
- Completed stages
- Failed stages
- Estimated remaining time
- Retry actions

---

## States

- Waiting
- Running
- Completed
- Failed
- Retrying

---

# Agent Status Card

## Purpose

Display information about an AI agent.

---

## Displays

- Agent name
- Current status
- Duration
- Tokens used
- AI model
- Last update

---

# Document Viewer

## Purpose

Display generated documents.

---

## Features

- Markdown rendering
- Table support
- Code highlighting
- Copy actions
- Search within document
- Table of contents

---

# JSON Viewer

## Purpose

Display structured AI outputs.

---

## Features

- Collapsible nodes
- Copy JSON
- Expand all
- Search
- Syntax highlighting

---

# Table

## Features

- Sorting
- Filtering
- Pagination
- Sticky headers
- Responsive layout
- Empty state
- Loading state

---

# Sidebar

## Sections

- Dashboard
- Projects
- Workspace
- Documents
- History
- Settings

---

## Behavior

- Collapsible
- Keyboard accessible
- Persistent selection
- Responsive drawer on mobile

---

# Navbar

## Contains

- Logo
- Search
- Notifications
- AI Status
- User Menu

---

# Modal

## Variants

- Information
- Confirmation
- Warning
- Error
- Fullscreen

---

## Required Features

- Escape to close
- Click outside
- Focus trapping
- Keyboard navigation

---

# Toast

## Types

- Success
- Warning
- Error
- Information

---

## Behavior

- Auto dismiss
- Pause on hover
- Stackable
- Accessible announcements

---

# Empty State

## Includes

- Illustration (optional)
- Title
- Description
- Primary action
- Secondary action

---

# Loading Overlay

## Displays

- Current AI stage
- Progress percentage
- Agent name
- Estimated time

Users should never be presented with a blank loading screen.

---

# Version Timeline

## Purpose

Display document history.

---

## Features

- Chronological order
- Version labels
- Restore
- Compare
- Delete (if allowed)

---

# Validation Report

## Displays

- Passed checks
- Failed checks
- Warnings
- Recommendations

---

# Command Palette

## Purpose

Provide fast keyboard navigation.

---

## Supported Actions

- Open project
- Generate document
- Search
- Export
- Navigate pages
- Settings

---

## Shortcut

`Ctrl + K` / `Cmd + K`

---

# Search Component

## Features

- Instant search
- Recent searches
- Suggestions
- Keyboard navigation
- Highlight matches

---

# File Upload

## Features

- Drag and drop
- Click to upload
- Progress indicator
- Validation
- Retry

---

# Notification Center

## Displays

- Generation completed
- Errors
- Updates
- Team activity (future)

---

# Component Rules

Every component must:

- Be reusable
- Be fully typed
- Support dark mode
- Support accessibility
- Support responsive layouts
- Be token-driven
- Avoid hardcoded styling
- Expose a documented API

---

# Naming Convention

Components use PascalCase.

Examples:

- Button
- PromptEditor
- AgentStatusCard
- ProjectCard
- VersionTimeline

---

# Folder Organization

```text
components/
├── foundation/
├── forms/
├── navigation/
├── feedback/
├── data-display/
├── ai/
├── layout/
└── shared/
```

---

# Definition of Success

The Component Library is successful when every screen in PromptForge can be assembled entirely from reusable, documented components without introducing inconsistent patterns or duplicate implementations.

Each component should be production-ready, accessible, responsive, and suitable for reuse across the entire platform.
