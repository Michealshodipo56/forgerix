export interface Domain {
  name: string;
  tld: string;
  /** true = registry reports no matching record, false = confirmed taken, null = not verified */
  available: boolean | null;
  /** Whether availability came from a live registry (RDAP) lookup. */
  verified: boolean;
  /** Typical registry reference price — only shown when registry reports no matching record. */
  price: string | null;
  /** Brand the domain was generated for, when the naming agent provided one. */
  brand?: string;
}

/**
 * Turns plain AI-suggested domain strings into rows for the Matched Domains UI.
 * Availability and price are filled in after a live registry check.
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
      available: null,
      verified: false,
      price: null,
    });

    if (domains.length >= limit) break;
  }

  return domains;
}
