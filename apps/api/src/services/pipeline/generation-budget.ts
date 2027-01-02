import type { AIMessage, AIGenerateOptions } from "../ai/types";
import type { AgentType } from "./types";

const FULL_REVIEW_AGENTS = new Set<AgentType>(["security", "scalability", "testing", "devops"]);
const LARGE_STRUCTURED_AGENTS = new Set<AgentType>(["prd", "architecture", "database", "security", "scalability", "testing", "devops", "prompt_generator"]);

/** A soft writing budget, never a reason to drop a required section/field. */
export function generationBudget(scale: string, agent: AgentType, retry = false): string {
  const words = scale === "small" ? "900–1,400" : scale === "medium" ? "1,400–2,200" : scale === "large" ? "2,000–3,000" : "2,500–3,500";
  const reviewWords = scale === "small" ? "650–950" : scale === "medium" ? "1,100–1,600" : words;
  const guidance = [
    `Match the ${scale} project scope. For Markdown aim for ${FULL_REVIEW_AGENTS.has(agent) ? reviewWords : words} words total, with short concrete bullets under each required heading rather than repeated narrative.`,
    "For structured JSON, use compact field values and concise lists. Retain every required heading, field, acceptance criterion, stable ID, blocker and downstream handoff. Exceed the target only when needed for genuine scope coverage; do not omit or invent requirements.",
    "Write the minimum complete document: state each decision once, then use stable IDs or heading references instead of repeating it. Use compact tables for repeated fields and 2–4 precise bullets per section when sufficient. Do not repeat upstream documents verbatim. Include only project-specific decisions, not generic boilerplate or duplicated conclusions.",
    "Plan the output space before writing: finish every required heading and final handoff. Use brief explicitly labelled assumptions, non-applicability statements, and references rather than large examples unless required.",
  ];
  if (agent === "user_stories" && scale === "small") {
    guidance.push("For this small project, prefer the minimum permitted 12 distinct stories, 3 personas and 4 epics when they cover all PRD requirements. Use 3 concise, specific acceptance criteria per story and add stories only where necessary to preserve scope coverage.");
  }
  if (agent === "prompt_generator") {
    guidance.push("Keep the execution blueprint focused on concrete acceptance criteria and implementation sequence; supporting prompt entries must be short and distinct rather than restating the blueprint. Include every exact heading, all four tool prompts and required arrays. Escape Markdown newlines correctly in the JSON string.");
  }
  if (retry) guidance.push("Previous output was incomplete or invalid. Return a complete response in the precise required format; use the shorter end of the budget without dropping mandatory content.");
  return guidance.join(" ");
}


/** Keep server-owned completeness and length rules at system priority; never
 * replace a specialist's contract or alter user-provided project evidence. */
export function withGenerationGuidance(messages: AIMessage[], guidance: string): AIMessage[] {
  const index = messages.findIndex(message => message.role === "system");
  const suffix = "\n\nDOCUMENT OUTPUT BUDGET (preserve every specialist requirement):\n" + guidance;
  return index === -1
    ? [{ role: "system", content: suffix.trim() }, ...messages]
    : messages.map((message, i) => i === index ? { ...message, content: message.content + suffix } : message);
}

/** A ceiling is not a token target. Avoid the known expensive 8K truncation
 * and duplicate requests on substantial Markdown/JSON documents. */
export function generationOptionsForAgent(agent: AgentType, options: AIGenerateOptions | undefined, retryAfterLength = false, provider?: string): AIGenerateOptions | undefined {
  if (!options?.maxTokens) return options;
  const deepSeekFlash = (provider === "evomap" && ["evomap-deepseek-flash", "evomap-deepseek-v4-flash"].includes(options.model ?? "")) ||
    (provider === "deepseek" && ["deepseek-flash", "deepseek-v4-flash"].includes(options.model ?? ""));
  const floor = deepSeekFlash && LARGE_STRUCTURED_AGENTS.has(agent) ? 16384 : deepSeekFlash && agent === "validation" ? 8192 : options.maxTokens;
  const initial = Math.max(options.maxTokens, floor);
  return { ...options, maxTokens: retryAfterLength ? Math.max(initial, Math.min(initial * 2, 16384)) : initial };
}
