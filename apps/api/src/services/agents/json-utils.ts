/**
 * Extract and parse a JSON object from model output that may be truncated,
 * wrapped in markdown fences, or padded with prose.
 */

export function extractJsonObject(content: string): unknown {
  const trimmed = (content || "").trim();
  if (!trimmed) {
    throw new Error("Model returned an empty response");
  }

  const candidates: string[] = [];

  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    candidates.push(fenced[1].trim());
  }

  const firstBrace = trimmed.indexOf("{");
  if (firstBrace >= 0) {
    candidates.push(trimmed.slice(firstBrace));
  }

  candidates.push(trimmed);

  let lastError: Error | null = null;
  for (const candidate of candidates) {
    for (const attempt of [candidate, repairTruncatedJson(candidate)]) {
      try {
        return JSON.parse(attempt);
      } catch (err) {
        lastError = err instanceof Error ? err : new Error(String(err));
      }
    }
  }

  throw new Error(
    `Unexpected end of JSON input (model output was truncated or incomplete). Preview: ${trimmed.slice(0, 180)}`,
  );
}

/**
 * Best-effort close of truncated JSON: finish open strings, then close
 * brackets/braces in reverse order of opening.
 */
export function repairTruncatedJson(input: string): string {
  let s = input.trim();
  if (!s) return s;

  // Strip trailing incomplete key/value fragments after last comma sometimes helps
  // but prefer structural repair first.

  let inString = false;
  let escape = false;
  const stack: string[] = [];

  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (inString) {
      if (escape) {
        escape = false;
      } else if (ch === "\\") {
        escape = true;
      } else if (ch === '"') {
        inString = false;
      }
      continue;
    }

    if (ch === '"') {
      inString = true;
    } else if (ch === "{" || ch === "[") {
      stack.push(ch);
    } else if (ch === "}" || ch === "]") {
      stack.pop();
    }
  }

  if (inString) {
    s += '"';
  }

  // Remove trailing comma before we close structures
  s = s.replace(/,\s*$/, "");

  while (stack.length > 0) {
    const open = stack.pop();
    s += open === "{" ? "}" : "]";
  }

  return s;
}
