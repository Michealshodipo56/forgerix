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
 * Neon Auth verifies bearer JWTs via JWKS. Prefer `authClient.token()` which
 * returns a JWT from the Better Auth JWT plugin. Do NOT use session.token —
 * that is an opaque session id and will fail JWKS verification on the API.
 */
async function getNeonAccessToken(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  try {
    const { authClient } = await import("../auth/client");

    if (typeof authClient.token === "function") {
      const result = await authClient.token();
      const fromToken =
        result?.data?.token ??
        result?.token ??
        (typeof result?.data === "string" ? result.data : null);
      if (typeof fromToken === "string" && fromToken.length > 0) {
        setAuthToken(fromToken);
        return fromToken;
      }
    }
  } catch {
    // fall through to localStorage
  }
  return null;
}

export async function getBearerToken(): Promise<string | null> {
  return (await getNeonAccessToken()) ?? getAuthToken();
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
