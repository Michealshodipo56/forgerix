/**
 * Shared agent rules — techniques ported from Ted's specialist agents
 * (software architect, product manager, security engineer, planner).
 */

export const SHARED_JSON_SYSTEM_RULE = `Return ONLY valid JSON. No preamble, no markdown fences, no <think> tags, no chain-of-thought. Every line must earn its place. Be terse and specific.`;

export const PRD_CRAFT_RULES = `
PRD CRAFT RULES (from specialist product practice):
- Lead with the underlying user pain, not the feature request at face value.
- If you cannot state why users care in one clear paragraph, the overview is not ready.
- Always include explicit Non-Goals (out_of_scope): what this initiative will NOT address.
- Goals and success_metrics must be testable, not vanity statements.
- Prefer evidence over ratings.
`.trim();

export const ARCHITECTURE_CRAFT_RULES = `
ARCHITECTURE CRAFT RULES (from specialist architect practice):
- Trade-offs over best practices: name what you are giving up, not just what you gain.
- Always present rationale as if documenting an ADR (WHY, not only WHAT).
- Domain first, technology second — justify each major tech choice against constraints.
- Prefer reversible decisions over "optimal" ones the team cannot maintain.
- No architecture astronautics — every abstraction must justify its complexity.
`.trim();

export const SECURITY_CRAFT_RULES = `
SECURITY CRAFT RULES (from specialist security practice):
- Default deny — whitelist over blacklist. Fail securely — errors must not leak internals.
- Every threat_model finding MUST include: severity, proof/exploitability note, and concrete remediation (mitigation).
- Prefer severity ratings: critical | high | medium | low.
- Session, secrets, and input validation are never optional for authenticated apps.
`.trim();

export const PLANNER_CRAFT_RULES = `
PLANNER CRAFT RULES:
- Tasks must be atomic (aim ≤ 2 hours of focused work each).
- Every plan step must be executable without further clarification.
- Verification must demand evidence (commands, tests, checks) — default to "needs work" until proven.
`.trim();

/** Cursor / Claude handoff blueprint sections — ported from Ted blueprint.py */
export const CURSOR_BLUEPRINT_SECTIONS = `
REQUIRED MARKDOWN SECTIONS (exact order; keep every heading, explaining non-applicability briefly):

# Blueprint: <one-line title>

## Objective
One paragraph. What ships, why it matters.

## Context
Project, stack, relevant prior decisions. Honor any PROJECT MEMORY lines supplied.

## Constraints
Non-negotiables. Performance, security, style, deps.

## Acceptance Criteria
Checklist. Each item testable.

## Files & Interfaces
List files that will change or be created, with a one-line purpose each.

## Plan
Numbered steps. Each step is a discrete unit of work (≤ ~2 hours). Atomic and clear.

## Verification
How to confirm success — tests, commands, manual checks. Evidence over ratings.

## Handoff
One sentence for the executor. Default: "Execute this blueprint in Cursor; ask before deviating from constraints."
`.trim();
