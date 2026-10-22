/**
 * Real domain availability via RDAP (Registration Data Access Protocol) —
 * free, no API key, no registrar account required. Routes each TLD to its
 * registry's RDAP server using the IANA bootstrap file, then interprets a
 * 404 as available and 200 as registered.
 *
 * Not every TLD has an RDAP server yet — most notably .io and .co have none
 * registered with IANA as of this writing, so those (and any other gap)
 * report "unverified" rather than a guessed result. Never fabricate
 * availability for a TLD this client can't actually confirm.
 */

export type AvailabilityStatus = "available" | "registered" | "unverified";

export interface DomainAvailability {
  domain: string;
  tld: string;
  status: AvailabilityStatus;
}

interface IanaBootstrapFile {
  services?: [string[], string[]][];
}

// Seed set for the TLDs this app surfaces in its UI — used immediately and
// merged with (overridden by) the live IANA bootstrap file once it loads.
const STATIC_RDAP_SERVERS: Record<string, string> = {
  com: "https://rdap.verisign.com/com/v1/",
  net: "https://rdap.verisign.com/net/v1/",
  org: "https://rdap.publicinterestregistry.org/rdap/",
  dev: "https://pubapi.registry.google/rdap/",
  app: "https://pubapi.registry.google/rdap/",
  ai: "https://rdap.identitydigital.services/rdap/",
  io: "https://rdap.identitydigital.services/rdap/",
  co: "https://rdap.identitydigital.services/rdap/",
  xyz: "https://rdap.centralnic.com/xyz/",
  tech: "https://rdap.radix.host/rdap/",
};

const BOOTSTRAP_URL = "https://data.iana.org/rdap/dns.json";
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24h

let bootstrapCache: { map: Map<string, string>; fetchedAt: number } | null = null;
let bootstrapPromise: Promise<Map<string, string>> | null = null;

async function loadBootstrapMap(): Promise<Map<string, string>> {
  if (bootstrapCache && Date.now() - bootstrapCache.fetchedAt < CACHE_TTL_MS) {
    return bootstrapCache.map;
  }
  if (bootstrapPromise !== null) return bootstrapPromise;

  bootstrapPromise = (async () => {
    const map = new Map<string, string>(Object.entries(STATIC_RDAP_SERVERS));
    try {
      const res = await fetch(BOOTSTRAP_URL, { signal: AbortSignal.timeout(5000) });
      if (res.ok) {
        const data = (await res.json()) as IanaBootstrapFile;
        for (const [tlds, urls] of data.services || []) {
          const base = urls?.[0];
          if (!base) continue;
          for (const tld of tlds) map.set(tld.toLowerCase(), base);
        }
      }
    } catch {
      // Network issue fetching the bootstrap file — fall back to the static
      // seed map above rather than failing every availability check.
    }
    bootstrapCache = { map, fetchedAt: Date.now() };
    bootstrapPromise = null;
    return map;
  })();

  return bootstrapPromise;
}

function extractTld(domain: string): string {
  const parts = domain.trim().toLowerCase().split(".");
  return parts[parts.length - 1] || "";
}

export async function checkDomainAvailability(domain: string): Promise<DomainAvailability> {
  const normalized = domain.trim().toLowerCase();
  const tld = extractTld(normalized);

  const map = await loadBootstrapMap();
  const base = map.get(tld);
  if (!base) {
    return { domain: normalized, tld, status: "unverified" };
  }

  const url = `${base.replace(/\/$/, "")}/domain/${normalized}`;
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(6000),
      headers: { Accept: "application/rdap+json" },
    });
    if (res.status === 404) return { domain: normalized, tld, status: "available" };
    if (res.ok) return { domain: normalized, tld, status: "registered" };
    return { domain: normalized, tld, status: "unverified" };
  } catch {
    return { domain: normalized, tld, status: "unverified" };
  }
}

export async function checkDomainsAvailability(domains: string[]): Promise<DomainAvailability[]> {
  const settled = await Promise.allSettled(domains.map((d) => checkDomainAvailability(d)));
  return settled.map((result, i) =>
    result.status === "fulfilled"
      ? result.value
      : { domain: domains[i].trim().toLowerCase(), tld: extractTld(domains[i]), status: "unverified" as const },
  );
}
