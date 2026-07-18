/**
 * Project memory — ported from Ted/Entity memory_store patterns.
 * Keyword-scoped facts/constraints/stack that survive across generations.
 */

export interface MemoryFact {
  id: string;
  content: string;
  tags: string[];
  createdAt: number;
}

export interface ProjectMemory {
  schema: 1;
  facts: MemoryFact[];
  constraints: string[];
  stack: string[];
  preferences: Record<string, string>;
}

export function emptyProjectMemory(): ProjectMemory {
  return {
    schema: 1,
    facts: [],
    constraints: [],
    stack: [],
    preferences: {},
  };
}

export function normalizeProjectMemory(raw: unknown): ProjectMemory {
  const empty = emptyProjectMemory();
  if (!raw || typeof raw !== "object") return empty;
  const m = raw as Partial<ProjectMemory>;
  return {
    schema: 1,
    facts: Array.isArray(m.facts)
      ? m.facts
          .filter((f) => f && typeof f.content === "string" && f.content.trim())
          .map((f) => ({
            id: typeof f.id === "string" ? f.id : createFactId(),
            content: String(f.content).trim(),
            tags: Array.isArray(f.tags)
              ? f.tags.map((t) => String(t).toLowerCase())
              : [],
            createdAt:
              typeof f.createdAt === "number" ? f.createdAt : Date.now(),
          }))
      : [],
    constraints: Array.isArray(m.constraints)
      ? m.constraints.map(String).filter((c) => c.trim())
      : [],
    stack: Array.isArray(m.stack)
      ? m.stack.map(String).filter((s) => s.trim())
      : [],
    preferences:
      m.preferences && typeof m.preferences === "object"
        ? Object.fromEntries(
            Object.entries(m.preferences).map(([k, v]) => [k, String(v)]),
          )
        : {},
  };
}

export function createFactId(): string {
  return Math.random().toString(16).slice(2, 10);
}

/** Ted-style keyword recall over facts (content ∪ tags). */
export function recallFacts(
  memory: ProjectMemory,
  query: string,
  limit = 8,
): MemoryFact[] {
  const tokens = tokenize(query);
  if (tokens.length === 0) {
    return [...memory.facts]
      .sort((a, b) => b.createdAt - a.createdAt)
      .slice(0, limit);
  }

  return [...memory.facts]
    .map((fact) => {
      const hay = tokenize(`${fact.content} ${fact.tags.join(" ")}`);
      const overlap = tokens.filter((t) => hay.includes(t)).length;
      return { fact, overlap };
    })
    .filter((x) => x.overlap > 0)
    .sort((a, b) => b.overlap - a.overlap || b.fact.createdAt - a.fact.createdAt)
    .slice(0, limit)
    .map((x) => x.fact);
}

/**
 * Inject into agent prompts as a PROJECT MEMORY block
 * (mirrors Ted's [fact:]/[project:] context lines).
 */
export function formatMemoryBlock(
  memory?: ProjectMemory | null,
  query?: string,
): string {
  if (!memory) return "";
  const normalized = normalizeProjectMemory(memory);
  const lines: string[] = [];

  if (normalized.stack.length > 0) {
    lines.push(`[stack] ${normalized.stack.join(", ")}`);
  }

  for (const c of normalized.constraints) {
    lines.push(`[constraint] ${c}`);
  }

  const facts = query
    ? recallFacts(normalized, query, 8)
    : [...normalized.facts].sort((a, b) => b.createdAt - a.createdAt).slice(0, 8);

  for (const f of facts) {
    const tagStr = f.tags.length ? ` tags=${f.tags.join(",")}` : "";
    lines.push(`[fact:${f.id}${tagStr}] ${f.content}`);
  }

  for (const [k, v] of Object.entries(normalized.preferences)) {
    lines.push(`[pref:${k}] ${v}`);
  }

  if (lines.length === 0) return "";

  return `PROJECT MEMORY (non-negotiable prior decisions — honor these):\n${lines.join("\n")}`;
}

export function enrichDescriptionWithMemory(
  description: string,
  memory?: ProjectMemory | null,
): string {
  // Always inject full memory for generation — do not filter by description
  // keywords (recall is for UI/search; agents must see all constraints/facts).
  const block = formatMemoryBlock(memory);
  if (!block) return description;
  return `${description}\n\n${block}`;
}

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s_-]/g, " ")
    .split(/\s+/)
    .filter((t) => t.length > 2 && !STOPWORDS.has(t));
}

const STOPWORDS = new Set([
  "the",
  "and",
  "for",
  "with",
  "that",
  "this",
  "from",
  "have",
  "will",
  "your",
  "into",
  "about",
  "when",
  "what",
  "which",
  "are",
  "was",
  "were",
  "been",
  "being",
  "use",
  "using",
  "used",
]);
