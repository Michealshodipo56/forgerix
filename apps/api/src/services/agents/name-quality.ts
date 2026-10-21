/**
 * Turns Naming Agent JSON into brand names the product can show.
 * The system prompt asks for domain objects (`{ domain, status, price }`).
 * The app also accepts plain strings. Idea-concatenations such as
 * "voice-firstassistant.io" are rejected.
 */

export interface PolishedCandidate {
  name: string;
  style: string;
  rationale: string;
  domains: string[];
}

const STOP_WORDS = new Set([
  "that",
  "this",
  "with",
  "from",
  "your",
  "have",
  "will",
  "into",
  "about",
  "using",
  "user",
  "users",
  "app",
  "apps",
  "application",
  "platform",
  "system",
  "software",
  "product",
  "project",
  "build",
  "create",
  "make",
  "help",
  "their",
  "them",
  "they",
  "when",
  "where",
  "what",
  "which",
  "would",
  "could",
  "should",
  "need",
  "want",
  "like",
  "just",
  "also",
  "more",
  "than",
  "then",
  "some",
  "such",
  "each",
  "over",
  "under",
  "after",
  "before",
  "through",
  "across",
  "between",
  "without",
  "within",
]);

export function ideaTokens(idea: string): string[] {
  return idea
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/[\s-]+/)
    .filter((word) => word.length > 3 && !STOP_WORDS.has(word));
}

export function extractDomainStrings(domains: unknown): string[] {
  if (!Array.isArray(domains)) return [];
  const out: string[] = [];
  for (const item of domains) {
    if (typeof item === "string" && item.trim()) {
      out.push(item.trim().toLowerCase());
      continue;
    }
    if (item && typeof item === "object" && "domain" in item) {
      const domain = (item as { domain?: unknown }).domain;
      if (typeof domain === "string" && domain.trim()) {
        out.push(domain.trim().toLowerCase());
      }
    }
  }
  return out;
}

export function isIdeaMash(value: string, tokens: string[]): boolean {
  const compact = value.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!compact) return true;
  if (tokens.length >= 2) {
    const pair = tokens[0] + tokens[1];
    if (pair.length >= 8 && compact.includes(pair)) return true;
  }
  const hits = tokens.filter((token) => compact.includes(token));
  return hits.length >= 2 && compact.length >= 12;
}

function isWeakDomain(domain: string, tokens: string[]): boolean {
  const label = domain.split(".")[0] || "";
  if (!/^[a-z0-9-]{3,22}$/.test(label)) return true;
  if (isIdeaMash(label, tokens)) return true;
  if (/^(get|try|my|use|the)[a-z0-9-]{8,}$/.test(label)) return true;
  if (/(app|hub|labs)$/.test(label) && label.length > 12) return true;
  return false;
}

export function domainsForBrand(name: string): string[] {
  const label = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (label.length < 3 || label.length > 16) return [];
  if (/(.)\1{3,}/.test(label)) return [];
  return [`${label}.com`, `${label}.co`, `${label}.io`, `${label}.app`];
}

function isWeakName(name: string, tokens: string[]): boolean {
  const trimmed = name.trim();
  if (trimmed.length < 3 || trimmed.length > 24) return true;
  if (trimmed.split(/\s+/).length > 3) return true;
  return isIdeaMash(trimmed, tokens);
}

export function polishCandidates(raw: unknown, idea: string): PolishedCandidate[] {
  const tokens = ideaTokens(idea);
  const list = Array.isArray(raw) ? raw : [];
  const polished: PolishedCandidate[] = [];

  for (const item of list) {
    if (!item || typeof item !== "object") continue;
    const record = item as Record<string, unknown>;
    const name = typeof record.name === "string" ? record.name.trim() : "";
    if (!name || isWeakName(name, tokens)) continue;

    const provided = extractDomainStrings(record.domains).filter(
      (domain) => !isWeakDomain(domain, tokens),
    );
    const domains = (provided.length > 0 ? provided : domainsForBrand(name)).slice(0, 4);
    if (domains.length === 0) continue;

    polished.push({
      name,
      style: typeof record.style === "string" && record.style.trim() ? record.style.trim() : "Invented",
      rationale: typeof record.rationale === "string" ? record.rationale.trim() : "",
      domains,
    });
  }

  return polished;
}
