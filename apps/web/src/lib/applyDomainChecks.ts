import type { DomainCheckResult } from "@/lib/api/domains";
import type { Domain } from "@/lib/domainDecoration";

/** Merge live registry checks into domain rows shown in the UI. */
export function applyDomainChecks(
  domains: Domain[],
  checks: DomainCheckResult[],
): Domain[] {
  const byName = new Map(checks.map((check) => [check.domain.toLowerCase(), check]));

  return domains.map((domain) => {
    const check = byName.get(domain.name.toLowerCase());
    if (!check) return domain;

    return {
      ...domain,
      available: check.available,
      verified: check.verified,
      price: check.available === true ? check.price : null,
    };
  });
}

/** Normalize saved session/project payloads from older builds. */
export function normalizeDomain(raw: unknown): Domain | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Partial<Domain>;
  if (typeof item.name !== "string" || !item.name.includes(".")) return null;

  const dotIndex = item.name.lastIndexOf(".");
  const tld = item.tld || item.name.slice(dotIndex);

  let available: boolean | null = null;
  if (item.available === true) available = true;
  else if (item.available === false) available = false;
  else if (typeof item.available === "boolean") available = item.available;

  return {
    name: item.name.toLowerCase(),
    tld,
    brand: item.brand,
    available,
    verified: item.verified ?? (available !== null),
    price: available === true ? item.price ?? null : null,
  };
}
