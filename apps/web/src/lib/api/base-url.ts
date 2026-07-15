const DEFAULT_API_ORIGIN = "http://localhost:3001";

/**
 * Server origin without the /api/v1 suffix.
 * Accepts either https://host or https://host/api/v1 in NEXT_PUBLIC_API_URL.
 */
export function getApiOrigin(): string {
  const raw = process.env.NEXT_PUBLIC_API_URL || `${DEFAULT_API_ORIGIN}/api/v1`;
  const trimmed = raw.replace(/\/+$/, "");

  if (trimmed.endsWith("/api/v1")) {
    return trimmed.slice(0, -"/api/v1".length);
  }

  return trimmed;
}

/** REST base URL — always ends with /api/v1 */
export function getApiBaseUrl(): string {
  return `${getApiOrigin()}/api/v1`;
}
