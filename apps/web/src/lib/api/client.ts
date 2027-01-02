import { getApiBaseUrl, getApiOrigin, shouldUseDevApiProxy, MutationDeliveryUncertainError, MutationNoHostError } from "./base-url";
import { safeRepositoryUrl } from "./repository-url";

export { getApiOrigin, getApiBaseUrl };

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
 * Neon Auth verifies bearer JWTs via JWKS. The same-origin token route returns
 * the short-lived JWT without exposing the provider's session cookie.
 */
async function getNeonAccessToken(): Promise<string | null> {
  if (typeof window === "undefined") return null;
  const delays = [0, 600, 1200, 2000];
  for (const delay of delays) {
    if (delay > 0) await new Promise((r) => setTimeout(r, delay));
    try {
      const response = await fetch("/api/auth/token", {
        credentials: "include",
        cache: "no-store",
      });
      if (!response.ok) continue;
      const payload = (await response.json()) as {
        token?: unknown;
        data?: { token?: unknown };
      };
      const token = payload.token ?? payload.data?.token;
      if (typeof token === "string" && token.length > 0) {
        return token;
      }
    } catch {
      // continue to next retry
    }
  }
  return null;
}

export async function getBearerToken(): Promise<string | null> {
  // The Neon session cookie is the source of truth. Never reuse a JWT from
  // browser storage after the provider says the session is unavailable.
  return getNeonAccessToken();
}

export class ApiCallError extends Error {
  readonly status: number;
  readonly repositoryUrl?: string;
  constructor(message: string, status: number, repositoryUrl?: string) {
    super(message);
    this.status = status;
    this.repositoryUrl = repositoryUrl;
  }
}

export async function apiCall<T>(
  endpoint: string,
  options: RequestInit = {},
): Promise<T> {
  const token = await getBearerToken();

  let response: Response;
  try {
    response = await fetch(`${getApiBaseUrl()}${endpoint}`, {
      ...options,
      credentials: "include",
      headers: {
        ...(options.body !== undefined && !(options.body instanceof FormData)
          ? { "Content-Type": "application/json" }
          : {}),
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
    });
  } catch (err) {
    if (err instanceof MutationDeliveryUncertainError || err instanceof MutationNoHostError) throw err;
    const hint = shouldUseDevApiProxy()
      ? " Make sure the API server is running (npm run dev in apps/api on port 3001)."
      : " Make sure the backend is running and NEXT_PUBLIC_API_URL points at a live API host.";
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
      repositoryUrl?: unknown;
    };
    throw new ApiCallError(error.error || error.message || response.statusText, response.status,
      safeRepositoryUrl(error.repositoryUrl, "github") ?? safeRepositoryUrl(error.repositoryUrl, "gitlab") ?? undefined);
  }

  return response.json() as Promise<T>;
}

export function resolveAssetUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (path.length <= 43720 && /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/.test(path)) return path;
  if (/^https?:\/\//i.test(path)) return path;
  if (!path.startsWith("/")) return null;
  const origin = getApiOrigin();
  return `${origin}${path}`;
}
