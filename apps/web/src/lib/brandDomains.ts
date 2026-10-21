import type { NameCandidate } from "@/lib/api/naming";
import { decorateDomains, type Domain } from "@/lib/domainDecoration";

export function withoutIdeaMashes(domains: Domain[], idea: string): Domain[] {
  const tokens = ideaTokens(idea);
  if (tokens.length < 2) return domains;
  return domains.filter((domain) => {
    const label = domain.name.split(".")[0] || "";
    if (isIdeaMash(label, tokens)) return false;
    if (/^(get|try|my|use)/.test(label) && isIdeaMash(label.replace(/^(get|try|my|use)/, ""), tokens)) {
      return false;
    }
    return true;
  });
}

const STOP_WORDS = new Set([
  "that", "this", "with", "from", "your", "have", "will", "into", "about",
  "using", "user", "users", "app", "application", "platform", "system",
  "product", "project", "build", "create", "their", "them", "they",
]);

function ideaTokens(idea: string): string[] {
  return idea
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, " ")
    .split(/[\s-]+/)
    .filter((word) => word.length > 3 && !STOP_WORDS.has(word));
}

function isIdeaMash(value: string, tokens: string[]): boolean {
  const compact = value.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (tokens.length >= 2) {
    const pair = tokens[0] + tokens[1];
    if (pair.length >= 8 && compact.includes(pair)) return true;
  }
  const hits = tokens.filter((token) => compact.includes(token));
  return hits.length >= 2 && compact.length >= 12;
}

/**
 * Domains worth showing for a project: the naming agent's own brand domains,
 * never the idea glued into a hostname.
 */
export function matchedDomainsFromCandidates(
  candidates: NameCandidate[],
  idea: string,
  limit = 6,
): Domain[] {
  const tokens = ideaTokens(idea);
  const brandByDomain = new Map<string, string>();
  const ordered: string[] = [];

  for (const candidate of candidates) {
    const brand = candidate.name?.trim();
    if (!brand || isIdeaMash(brand, tokens)) continue;
    for (const raw of candidate.domains) {
      const domain = raw.trim().toLowerCase();
      const label = domain.split(".")[0] || "";
      if (!domain.includes(".") || isIdeaMash(label, tokens)) continue;
      if (/^(get|try|my|use)/.test(label) && label.length > 10) continue;
      if (brandByDomain.has(domain)) continue;
      brandByDomain.set(domain, brand);
      ordered.push(domain);
      if (ordered.length >= limit) break;
    }
    if (ordered.length >= limit) break;
  }

  return decorateDomains(ordered, limit).map((domain) => ({
    ...domain,
    brand: brandByDomain.get(domain.name),
  }));
}
