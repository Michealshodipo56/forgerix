type Scope = "local" | "session";

/** Never adopt a device-wide value whose account cannot be determined. */
export function accountStorageKey(base: string, accountId: string | null | undefined): string | null {
  return accountId ? `${base}:account:${encodeURIComponent(accountId)}` : null;
}

export function readAccountValue(scope: Scope, base: string, accountId: string | null | undefined): string | null {
  const key = accountStorageKey(base, accountId);
  if (!key || typeof window === "undefined") return null;
  try {
    return (scope === "local" ? window.localStorage : window.sessionStorage).getItem(key);
  } catch {
    return null;
  }
}

export function writeAccountValue(scope: Scope, base: string, accountId: string | null | undefined, value: string): void {
  const key = accountStorageKey(base, accountId);
  if (!key || typeof window === "undefined") return;
  try {
    (scope === "local" ? window.localStorage : window.sessionStorage).setItem(key, value);
  } catch {
    // Storage may be disabled.
  }
}
