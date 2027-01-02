import { apiCall } from "./client";

export type AvailabilityStatus = "available" | "registered" | "unverified";

export interface DomainCheckResult {
  domain: string;
  tld: string;
  status: AvailabilityStatus;
  /** true = registry returned a matching RDAP not-found response, false = confirmed registered, null = unverifiable (no RDAP for this TLD). */
  available: boolean | null;
  /** false when this TLD has no RDAP service and the result couldn't be confirmed. */
  verified: boolean;
  /** Typical registry/registrar reference price — not a live quote. Present only when available. */
  price: string | null;
}

export const domainsApi = {
  /**
   * Check real domain availability (RDAP) for a batch of domain strings.
   */
  async check(domains: string[]): Promise<{ success: boolean; data: DomainCheckResult[] }> {
    return apiCall("/domains/check", {
      method: "POST",
      body: JSON.stringify({ domains }),
    });
  },
};
