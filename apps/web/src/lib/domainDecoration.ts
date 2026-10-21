export interface Domain {
  name: string;
  price: string;
  available: boolean;
  tld: string;
  /** Brand the domain was generated for, when the naming agent provided one. */
  brand?: string;
}

const TLD_PRICES: Record<string, string> = {
  ".com": "$12/yr",
  ".co": "$25/yr",
  ".io": "$49/yr",
  ".ai": "$89/yr",
  ".app": "$20/yr",
  ".dev": "$25/yr",
};

/**
 * Turns plain AI-suggested domain strings (e.g. "voltpath.com") into the
 * shape the Matched Domains UI displays. Availability stays open until a
 * registry check says otherwise. Prices are typical registry rates.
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
    domains.push({
      name,
      tld,
      price: TLD_PRICES[tld] || "$15/yr",
      available: true,
    });

    if (domains.length >= limit) break;
  }

  return domains;
}
