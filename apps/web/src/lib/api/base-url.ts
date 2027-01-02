import { isRenderHostedApi, warmRenderOrigin } from "./render-warmup";

const DEFAULT_API_ORIGIN = "http://localhost:3001";
const DEFAULT_FALLBACK_ORIGIN = "https://forgerix-api.145-241-223-113.nip.io";

const FAILOVER_KEY = "pf_api_failover_active";

export class MutationDeliveryUncertainError extends Error {
  constructor() {
    super("The connection ended before the server confirmed this change. Check whether it was saved before trying again.");
    this.name = "MutationDeliveryUncertainError";
  }
}

export class MutationNoHostError extends Error {
  constructor() {
    super("Neither API host is ready. No change was submitted. Try again when the backend is available.");
    this.name = "MutationNoHostError";
  }
}

export function shouldUseDevApiProxy(): boolean {
  // Production builds must never proxy to localhost — Vercel/hosting has no
  // rewrite to the Render API. Always use NEXT_PUBLIC_API_URL there.
  if (process.env.NODE_ENV === "production") {
    return false;
  }
  if (typeof window === "undefined") {
    return process.env.NEXT_PUBLIC_USE_API_PROXY === "true";
  }
  return (
    process.env.NEXT_PUBLIC_USE_API_PROXY === "true" ||
    window.location.hostname === "localhost"
  );
}

// ─── helpers ──────────────────────────────────────────────────────────────────

function stripTrailingSlash(s: string) {
  return s.replace(/\/+$/, "");
}

/** Extract the bare origin (no /api/v1) from a raw URL string. */
function toOrigin(raw: string): string {
  const trimmed = stripTrailingSlash(raw);
  return trimmed.endsWith("/api/v1")
    ? trimmed.slice(0, -"/api/v1".length)
    : trimmed;
}

/** REST base — always origin + /api/v1, even if the env var omitted the suffix. */
function toApiBase(raw: string): string {
  return `${toOrigin(raw)}/api/v1`;
}

function getPrimaryOriginRaw(): string {
  return (
    process.env.NEXT_PUBLIC_API_URL ??
    `${DEFAULT_API_ORIGIN}/api/v1`
  );
}

export function getFallbackOriginRaw(): string {
  return (
    process.env.NEXT_PUBLIC_FALLBACK_API_URL ??
    `${DEFAULT_FALLBACK_ORIGIN}/api/v1`
  );
}

function clearStoredFailover(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(FAILOVER_KEY);
  } catch {
    /* storage not available */
  }
}

function isGatewayFailure(status: number): boolean {
  return status === 502 || status === 503 || status === 504;
}

// ─── Public helpers ────────────────────────────────────────────────────────────

/**
 * Server origin without the /api/v1 suffix.
 * Always the primary API — failover is handled per-request by the fetch
 * interceptor so a stale localStorage flag cannot pin the app to a dead host.
 */
export function getApiOrigin(): string {
  if (shouldUseDevApiProxy()) {
    if (typeof window !== "undefined") {
      return window.location.origin;
    }
    return "http://localhost:3000";
  }

  return toOrigin(getPrimaryOriginRaw());
}

/** REST base URL — always ends with /api/v1 */
export function getApiBaseUrl(): string {
  if (shouldUseDevApiProxy()) {
    return "/api/v1";
  }
  return toApiBase(getPrimaryOriginRaw());
}

// ─── Global fetch interceptor (client-side only) ──────────────────────────────

if (typeof window !== "undefined" && !shouldUseDevApiProxy()) {
  const primaryBase = toApiBase(getPrimaryOriginRaw());
  const fallbackBase = toApiBase(getFallbackOriginRaw());

  // Drop a leftover pin from older builds that routed every request through
  // the fallback origin via localStorage (including suspended Render hosts).
  clearStoredFailover();

  if (fallbackBase && fallbackBase !== primaryBase) {
    const originalFetch = window.fetch.bind(window);

    let failoverActive = false;
    let fallbackDisabled = false;
    let fallbackHealth: Promise<boolean> | null = null;
    let primaryReadyUntil = 0;
    let primaryReadiness: Promise<boolean> | null = null;

    const fallbackHealthUrl = `${toOrigin(fallbackBase)}/health`;
    const primaryHealthUrl = `${toOrigin(primaryBase)}/health`;

    const probe = async (url: string, timeoutMs = 5000): Promise<boolean> => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), timeoutMs);
      try {
        const res = await originalFetch(url, {
          method: "GET", credentials: "omit", cache: "no-store", redirect: "error",
          signal: controller.signal,
        });
        return res.ok;
      } catch {
        return false;
      } finally { clearTimeout(timer); }
    };

    const markPrimaryReady = () => { primaryReadyUntil = Date.now() + 30_000; };
    const ensurePrimaryUsable = (): Promise<boolean> => {
      if (Date.now() < primaryReadyUntil) return Promise.resolve(true);
      if (!primaryReadiness) {
        primaryReadiness = probe(primaryHealthUrl).then((ok) => {
          if (ok) markPrimaryReady();
          return ok;
        }).finally(() => { primaryReadiness = null; });
      }
      return primaryReadiness;
    };

    const ensureFallbackUsable = (): Promise<boolean> => {
      if (fallbackDisabled) return Promise.resolve(false);
      if (!fallbackHealth) {
        // A sleeping free Render service may need a full cold start. Give its
        // one readiness request time to finish; never retry or poll Render.
        fallbackHealth = probe(fallbackHealthUrl, isRenderHostedApi(fallbackBase) ? 75_000 : 5000).then((ok) => {
          if (!ok) fallbackDisabled = true;
          return ok;
        });
      }
      return fallbackHealth;
    };

    // A Render fallback should only wake when a request needs failover.
    // Other fallback providers keep their existing preflight behavior.
    if (!isRenderHostedApi(fallbackBase)) void ensureFallbackUsable();

    const rewrite = (url: string): string =>
      url.startsWith(primaryBase)
        ? fallbackBase + url.slice(primaryBase.length)
        : url;

    const extractUrl = (input: RequestInfo | URL): string => {
      if (typeof input === "string") return input;
      if (input instanceof URL) return input.href;
      return input.url;
    };

    const rewriteInput = (
      input: RequestInfo | URL,
      newUrl: string,
    ): RequestInfo | URL => {
      if (typeof input === "string") return newUrl;
      if (input instanceof URL) return new URL(newUrl);
      return new Request(newUrl, input);
    };

    window.fetch = async function (
      input: RequestInfo | URL,
      init?: RequestInit,
    ): Promise<Response> {
      const url = extractUrl(input);

      if (!url.startsWith(primaryBase)) {
        return originalFetch(input, init);
      }

      const requestMethod = (init?.method ?? (input instanceof Request ? input.method : "GET")).toUpperCase();
      const isSafeRead = ["GET", "HEAD", "OPTIONS"].includes(requestMethod);
      const signal = init?.signal ?? (input instanceof Request ? input.signal : undefined);
      const abortIfNeeded = () => {
        if (signal?.aborted) throw new DOMException("Request aborted", "AbortError");
      };
      if (!isSafeRead) {
        // A failed write response does not prove the operation failed. Replaying
        // it on another host can duplicate a repository, invite, or generation.
        // Choose a host using only a safe readiness check BEFORE dispatch, then
        // send the mutation exactly once, regardless of its response status.
        abortIfNeeded();
        const usePrimary = !failoverActive && await ensurePrimaryUsable();
        let target = input;
        if (!usePrimary) {
          abortIfNeeded();
          warmRenderOrigin(fallbackBase);
          if (!(await ensureFallbackUsable())) throw new MutationNoHostError();
          abortIfNeeded();
          failoverActive = true;
          target = rewriteInput(input, rewrite(url));
        }
        abortIfNeeded();
        try {
          const response = await originalFetch(target, init);
          const isJson = /(?:application\/json|\+json)/i.test(response.headers.get("content-type") ?? "");
          if (isGatewayFailure(response.status) && !isJson) {
            // An infrastructure gateway response cannot establish whether the
            // server committed the write. Do not suggest an automatic retry.
            throw new MutationDeliveryUncertainError();
          }
          if (usePrimary) markPrimaryReady();
          return response;
        } catch (error) {
          if (usePrimary) primaryReadyUntil = 0;
          if (signal?.aborted) throw error;
          throw new MutationDeliveryUncertainError();
        }
      }

      const tryFallback = async (): Promise<Response | null> => {
        // This call is reached only if the primary request failed or the
        // fallback has already been selected. Keep the readiness check.
        warmRenderOrigin(fallbackBase);
        if (!(await ensureFallbackUsable())) return null;
        failoverActive = true;
        return originalFetch(rewriteInput(input, rewrite(url)), init);
      };

      if (failoverActive) {
        const fallbackResponse = await tryFallback();
        if (fallbackResponse && !isGatewayFailure(fallbackResponse.status)) {
          return fallbackResponse;
        }
        failoverActive = false;
      }

      try {
        const response = await originalFetch(input, init);

        if (isGatewayFailure(response.status)) {
          primaryReadyUntil = 0;
          const fallbackResponse = await tryFallback();
          if (fallbackResponse && !isGatewayFailure(fallbackResponse.status)) {
            return fallbackResponse;
          }
        } else markPrimaryReady();

        return response;
      } catch (err) {
        primaryReadyUntil = 0;
        // Cancellation is intentional and must not wake or replay on fallback.
        if (init?.signal?.aborted || (input instanceof Request && input.signal.aborted)) throw err;
        const fallbackResponse = await tryFallback();
        if (fallbackResponse) {
          return fallbackResponse;
        }
        throw err;
      }
    };

    const checkPrimary = async () => {
      if (!failoverActive) return;
      if (await probe(primaryHealthUrl)) {
        failoverActive = false;
        markPrimaryReady();
      }
    };

    setInterval(() => {
      void checkPrimary();
    }, 30_000);
  }
}
