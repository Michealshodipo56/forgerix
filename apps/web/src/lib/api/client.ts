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
 * The API verifies Neon Auth access tokens (EdDSA/JWKS). The bearer we send must
 * therefore be the current Neon Auth access token. We dynamically import the
 * client-only auth module so this file stays importable from any context, and
 * fall back to a legacy localStorage token if Neon Auth is unavailable.
 */
async function getNeonAccessToken(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  try {
    const { authClient } = await import("../auth/client");
    const result = await authClient.getAccessToken();
    return result?.accessToken ?? null;
  } catch {
    return null;
  }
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
