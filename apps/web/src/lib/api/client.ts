import { getApiBaseUrl, getApiOrigin, shouldUseDevApiProxy } from "./base-url";

export const API_BASE = getApiBaseUrl();

export { getApiOrigin };

export function clearLegacyAuthTokens(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem("auth_token");
    localStorage.removeItem("authToken");
  } catch {
    // Browser storage may be disabled; Neon cookies still own the session.
  }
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

    const result = await authClient.token();
    const fromData = result.data?.token;

    if (typeof fromData === "string" && fromData.length > 0) {
      return fromData;
    }

    // If we got nothing (race: session not yet propagated), wait briefly and retry once
    await new Promise((r) => setTimeout(r, 600));
    const retry = await authClient.token();
    const fromRetry = retry.data?.token;

    if (typeof fromRetry === "string" && fromRetry.length > 0) {
      return fromRetry;
    }
  } catch {
    // Token endpoint not reachable or session not active — fall through
  }
  return null;
}

export async function getBearerToken(): Promise<string | null> {
  // The Neon session cookie is the source of truth. Never reuse a JWT from
  // browser storage after the provider says the session is unavailable.
  return getNeonAccessToken();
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
    const hint = shouldUseDevApiProxy()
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
