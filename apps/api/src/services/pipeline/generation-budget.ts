import type { AgentType } from "./types";

/** A soft writing budget, never a reason to drop a required section/field. */
export function generationBudget(scale: string, agent: AgentType, retry = false): string {
  const words = scale === "small" ? "900–1,400" : scale === "medium" ? "1,400–2,200" : scale === "large" ? "2,000–3,000" : "2,500–3,500";
  const guidance = [
    `Match the ${scale} project scope. For Markdown aim for ${words} words total, with short concrete bullets under each required heading rather than repeated narrative.`,
    "For structured JSON, use compact field values and concise lists. Retain every required heading, field, acceptance criterion, stable ID, blocker and downstream handoff. Exceed the target only when needed for genuine scope coverage; do not omit or invent requirements.",
    "Do not repeat upstream documents verbatim. Include only project-specific decisions, not generic boilerplate or duplicated conclusions.",
  ];
  if (agent === "user_stories" && scale === "small") {
    guidance.push("For this small project, prefer the minimum permitted 12 distinct stories, 3 personas and 4 epics when they cover all PRD requirements. Use 3 concise, specific acceptance criteria per story and add stories only where necessary to preserve scope coverage.");
  }
  if (retry) guidance.push("Previous output was incomplete or invalid. Return a complete response in the precise required format; use the shorter end of the budget without dropping mandatory content.");
  return guidance.join(" ");
}
