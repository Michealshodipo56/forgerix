export const SEARCH_TLDS = [".com", ".io", ".ai", ".dev", ".app", ".co", ".xyz", ".tech", ".net", ".org"];

const label = /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/;

/** A complete typed domain takes precedence over the selector. Never silently
 * transform example.com into examplecom.com or strip arbitrary characters. */
export function parseDirectDomainSearch(input: string, selectedTld: string): { base: string; tld: string; domains: string[] } | null {
  const parts = input.trim().toLowerCase().split(".");
  const base = parts[0];
  if (parts.length > 2 || !label.test(base ?? "")) return null;
  const tld = parts.length === 2 ? "." + parts[1] : selectedTld;
  if (!SEARCH_TLDS.includes(tld)) return null;
  const alternate = SEARCH_TLDS.filter(item => item !== tld).slice(0, 5);
  return { base, tld, domains: [base + tld, ...alternate.map(item => base + item)] };
}
