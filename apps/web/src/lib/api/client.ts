import { getApiBaseUrl, getApiOrigin, useDevApiProxy } from "./base-url";

export const API_BASE = getApiBaseUrl();

export { getApiOrigin };

export const AUTH_TOKEN_KEY = "auth_token";

export function getAuthToken(): string | null {
  if (typeof window === "undefined") return null;
  return (
    localStorage.getItem(AUTH_TOKEN_KEY) ||
    localStorage.getItem("authToken")
  );
}

export function setAuthToken(token: string): void {
  localStorage.setItem(AUTH_TOKEN_KEY, token);
  localStorage.removeItem("authToken");
}

export function clearAuthToken(): void {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem("authToken");
}

/**
 * Neon Auth verifies bearer JWTs via JWKS. `authClient.token()` from the
 * JWT plugin returns `{ data: { token: string } }` (BetterFetchResponse).
 * We must NOT use the opaque session cookie token — only the JWT from this endpoint.
 */
async function getNeonAccessToken(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  try {
    const { authClient } = await import("../auth/client");

    if (typeof authClient.token !== "function") return null;

    // First attempt
    const result = await authClient.token();

    // BetterFetchResponse shape: { data: { token: string }, error: ... }
    const fromData =
      result?.data?.token ??
      // fallback shapes just in case the library version differs
      (typeof (result as Record<string, unknown>)?.["token"] === "string"
        ? (result as Record<string, unknown>)["token"]
        : null) ??
      (typeof result?.data === "string" ? result.data : null);

    if (typeof fromData === "string" && fromData.length > 0) {
      setAuthToken(fromData);
      return fromData;
    }

    // If we got nothing (race: session not yet propagated), wait briefly and retry once
    await new Promise((r) => setTimeout(r, 600));
    const retry = await authClient.token();
    const fromRetry =
      retry?.data?.token ??
      (typeof retry?.data === "string" ? retry.data : null);

    if (typeof fromRetry === "string" && fromRetry.length > 0) {
      setAuthToken(fromRetry);
      return fromRetry;
    }
  } catch {
    // Token endpoint not reachable or session not active — fall through
  }
  return null;
}

export async function getBearerToken(): Promise<string | null> {
  // Always try to get a fresh JWT first; fall back to cached one in localStorage
  const fresh = await getNeonAccessToken();
  return fresh ?? getAuthToken();
}

export async function apiCall<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const token = await getBearerToken();

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      credentials: "include",
      headers: {
        ...(options.body instanceof FormData
          ? {}
          : { "Content-Type": "application/json" }),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
    });
  } catch (err) {
    const hint = useDevApiProxy()
      ? " Make sure the API server is running (npm run dev in apps/api on port 3001)."
      : " Make sure the backend is running and NEXT_PUBLIC_API_URL is set correctly.";
    throw new Error(
      `Could not reach the API server.${hint}${
        err instanceof Error && err.message ? ` (${err.message})` : ""
      }`,
    );
  }

  if (!response.ok) {
    const error = (await response.json().catch(() => ({}))) as {
      error?: string;
      message?: string;
    };
    throw new Error(error.error || error.message || response.statusText);
  }

  return response.json() as Promise<T>;
}

export function resolveAssetUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.startsWith("http")) return path;
  const origin = API_BASE.replace(/\/api\/v1$/, "");
  return `${origin}${path}`;
}
