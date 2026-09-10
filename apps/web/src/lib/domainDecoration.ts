export interface Domain {
  name: string;
  price: string;
  available: boolean;
  tld: string;
}

const TLD_PRICES: Record<string, string> = {
  ".com": "$12/yr",
  ".co": "$25/yr",
  ".io": "$49/yr",
  ".ai": "$89/yr",
  ".app": "$20/yr",
  ".dev": "$25/yr",
};

/** Small stable hash so the same domain string always decorates the same way. */
function stableHash(input: string): number {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash << 5) - hash + input.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

/**
 * Turns plain AI-suggested domain strings (e.g. "voltpath.com") into the
 * illustrative price/availability shape the Matched Domains UI displays.
 * Not a live registrar lookup — no availability/price claim here is
 * authoritative, matching this app's existing domain-search UI precedent.
 */
export function decorateDomains(domainStrings: string[], limit = 6): Domain[] {
  const seen = new Set<string>();
  const domains: Domain[] = [];

  for (const raw of domainStrings) {
    const name = raw.trim().toLowerCase();
    if (!name || seen.has(name)) continue;
    seen.add(name);

    const dotIndex = name.lastIndexOf(".");
    const tld = dotIndex >= 0 ? name.slice(dotIndex) : "";
    const hash = stableHash(name);

    domains.push({
      name,
      tld,
      price: TLD_PRICES[tld] || "$15/yr",
      // ~1 in 5 shown as taken, purely for illustrative variety.
      available: hash % 5 !== 0,
    });

    if (domains.length >= limit) break;
  }

  return domains;
}
