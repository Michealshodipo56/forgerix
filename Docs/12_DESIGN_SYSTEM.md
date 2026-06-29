# 12_DESIGN_SYSTEM.md

**Project:** PromptForge

**Version:** 1.0.0

**Status:** Draft

**Owner:** Micheal

---

# Overview

The PromptForge Design System defines the visual language, interaction principles, component standards, and motion guidelines used throughout the platform.

Its purpose is to ensure consistency, scalability, accessibility, and maintainability across every screen and feature.

Every UI element must adhere to this design system.

---

# Design Philosophy

PromptForge should feel:

- Professional
- Modern
- Intelligent
- Developer-first
- Premium
- Minimal
- Fast
- Trustworthy

The interface should communicate confidence without unnecessary complexity.

---

# Brand Personality

PromptForge is:

- An AI Software Architect
- A technical workspace
- A developer productivity platform
- An engineering tool

It is **not**:

- A marketing-heavy website
- A playful consumer app
- A social network
- A dashboard overloaded with widgets

---

# Visual Principles

## Clarity First

Information should always be easier to understand than it is to decorate.

---

## Consistency

Every spacing value, button, icon, and interaction should come from reusable design tokens.

---

## Progressive Disclosure

Show only what users need at the current step.

Reveal advanced functionality only when relevant.

---

## Calm Interfaces

Avoid visual noise.

Animations, gradients, and effects should support usability—not distract from it.

---

# Color System

## Primary

Used for primary actions and key highlights.

- Primary 50
- Primary 100
- Primary 200
- Primary 300
- Primary 400
- Primary 500 (Brand)
- Primary 600
- Primary 700
- Primary 800
- Primary 900

---

## Neutral

Used for surfaces and typography.

- Neutral 0
- Neutral 50
- Neutral 100
- Neutral 200
- Neutral 300
- Neutral 400
- Neutral 500
- Neutral 600
- Neutral 700
- Neutral 800
- Neutral 900
- Neutral 950

---

## Semantic Colors

### Success

- Success Light
- Success
- Success Dark

### Warning

- Warning Light
- Warning
- Warning Dark

### Error

- Error Light
- Error
- Error Dark

### Info

- Info Light
- Info
- Info Dark

---

# Typography

## Font Families

### Display

Used for large marketing headings.

---

### UI Font

Used for:

- Navigation
- Forms
- Buttons
- Cards
- Tables
- Documents

---

### Monospace

Used for:

- Code
- JSON
- Architecture
- APIs
- Schemas
- Terminal output

---

# Type Scale

Display XL

Display L

Display M

Heading 1

Heading 2

Heading 3

Heading 4

Body Large

Body

Body Small

Caption

Label

Code

---

# Spacing Scale

Use a consistent spacing system.

Example scale:

- 4
- 8
- 12
- 16
- 20
- 24
- 32
- 40
- 48
- 64
- 80
- 96

Never introduce arbitrary spacing values.

---

# Border Radius

Small

Medium

Large

Extra Large

Full

Each component should use the nearest design token.

---

# Shadows

Elevation should communicate hierarchy.

Levels:

- XS
- Small
- Medium
- Large
- XL

Avoid excessive shadows.

---

# Layout System

Maximum content width

Container sizes

Sidebar width

Navigation height

Workspace padding

Document width

Modal widths

Drawer widths

Sticky regions

---

# Grid System

Responsive grid

Desktop

Tablet

Mobile

Large displays

Every page should follow the same grid.

---

# Iconography

Icons should:

- Be simple
- Be recognizable
- Use a single icon family
- Maintain consistent stroke widths

Avoid mixing icon styles.

---

# Buttons

Variants

- Primary
- Secondary
- Ghost
- Outline
- Destructive

States

- Default
- Hover
- Active
- Focus
- Disabled
- Loading

Every button should support keyboard navigation.

---

# Inputs

Supported inputs

- Text
- Password
- Search
- Textarea
- Select
- Checkbox
- Radio
- Switch

States

- Default
- Focus
- Error
- Success
- Disabled

---

# Cards

PromptForge uses cards extensively.

Cards should support:

- Header
- Body
- Footer
- Actions
- Status
- Loading

---

# Navigation

Components

- Top Navigation
- Sidebar
- Breadcrumbs
- Tabs
- Command Palette

Navigation should remain consistent across the application.

---

# Tables

Tables should support:

- Sorting
- Filtering
- Pagination
- Selection
- Empty states
- Loading states

---

# Modals

Every modal must include:

- Title
- Description
- Close action
- Escape support
- Focus trapping

---

# Drawers

Use drawers for:

- Document previews
- AI generation details
- Version history
- Settings

---

# Notifications

Support:

- Success
- Warning
- Error
- Information

Notifications should never block user workflows.

---

# Loading States

Replace blank screens with:

- Skeleton loaders
- Progress indicators
- Streaming content
- Agent progress

Avoid spinners when meaningful progress can be shown.

---

# Empty States

Every empty screen should include:

- Explanation
- Primary action
- Helpful illustration (optional)

---

# Motion System

Motion should communicate state changes.

Use animations for:

- Page transitions
- Modals
- Drawers
- Dropdowns
- Cards
- Lists
- Notifications

Animations should be subtle and purposeful.

---

# Accessibility

All components must support:

- Keyboard navigation
- Screen readers
- Focus indicators
- High contrast
- Reduced motion preferences

Accessibility is a requirement, not an enhancement.

---

# Responsive Design

Support:

- Mobile
- Tablet
- Laptop
- Desktop
- Ultra-wide displays

The workspace should adapt gracefully across all sizes.

---

# Performance

UI should prioritize:

- Fast rendering
- Minimal layout shifts
- Lazy loading
- Efficient animations

Target:

- Lighthouse 90+
- Excellent Core Web Vitals

---

# Component Library

The design system includes:

- Buttons
- Inputs
- Cards
- Tables
- Tabs
- Accordions
- Modals
- Drawers
- Tooltips
- Dropdowns
- Toasts
- Progress indicators
- Command palette
- AI generation timeline
- Document editor
- Code blocks
- File explorer
- Breadcrumbs
- Navigation
- Search bar

Every component should be reusable and token-driven.

---

# Design Tokens

All colors, spacing, typography, shadows, radii, and motion values should be exposed as reusable design tokens.

No hardcoded visual values should exist in components.

---

# Definition of Success

The PromptForge Design System is successful when every page feels like part of the same product, every interaction is predictable, every component is reusable, and the interface communicates professionalism, clarity, and trust.

A developer should be able to build any new screen using existing design tokens and components without introducing visual inconsistencies.
