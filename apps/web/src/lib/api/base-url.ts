const DEFAULT_API_ORIGIN = "http://localhost:3001";
const DEFAULT_FALLBACK_ORIGIN = "https://forgerix-cvvp.onrender.com";

const FAILOVER_KEY = "pf_api_failover_active";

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

function getPrimaryOriginRaw(): string {
  return (
    process.env.NEXT_PUBLIC_API_URL ??
    `${DEFAULT_API_ORIGIN}/api/v1`
  );
}

function getFallbackOriginRaw(): string {
  return (
    process.env.NEXT_PUBLIC_FALLBACK_API_URL ??
    `${DEFAULT_FALLBACK_ORIGIN}/api/v1`
  );
}

function isFailoverActive(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return localStorage.getItem(FAILOVER_KEY) === "true";
  } catch {
    return false;
  }
}

// ─── Public helpers ────────────────────────────────────────────────────────────

/**
 * Server origin without the /api/v1 suffix.
 * Returns the fallback origin when failover is active.
 */
export function getApiOrigin(): string {
  if (shouldUseDevApiProxy()) {
    if (typeof window !== "undefined") {
      return window.location.origin;
    }
    return "http://localhost:3000";
  }

  return isFailoverActive()
    ? toOrigin(getFallbackOriginRaw())
    : toOrigin(getPrimaryOriginRaw());
}

/** REST base URL — always ends with /api/v1 */
export function getApiBaseUrl(): string {
  if (shouldUseDevApiProxy()) {
    return "/api/v1";
  }
  return `${getApiOrigin()}/api/v1`;
}

// ─── Global fetch interceptor (client-side only) ──────────────────────────────

if (typeof window !== "undefined" && !shouldUseDevApiProxy()) {
  const primaryBase = stripTrailingSlash(getPrimaryOriginRaw()); // e.g. https://api.app.com/api/v1
  const fallbackBase = stripTrailingSlash(getFallbackOriginRaw());

  // Only install if a distinct fallback is configured
  if (fallbackBase && primaryBase !== fallbackBase) {
    const originalFetch = window.fetch.bind(window);

    let failoverActive = isFailoverActive();

    /** Re-write a URL that starts with primaryBase to use fallbackBase. */
    const rewrite = (url: string): string =>
      url.startsWith(primaryBase)
        ? fallbackBase + url.slice(primaryBase.length)
        : url;

    /** Coerce any RequestInfo to a plain string URL. */
    const extractUrl = (input: RequestInfo | URL): string => {
      if (typeof input === "string") return input;
      if (input instanceof URL) return input.href;
      return input.url;
    };

    /** Build a new RequestInfo with the rewritten URL. */
    const rewriteInput = (
      input: RequestInfo | URL,
      newUrl: string
    ): RequestInfo | URL => {
      if (typeof input === "string") return newUrl;
      if (input instanceof URL) return new URL(newUrl);
      return new Request(newUrl, input);
    };

    window.fetch = async function (
      input: RequestInfo | URL,
      init?: RequestInit
    ): Promise<Response> {
      const url = extractUrl(input);

      // Only intercept calls that target the primary API
      if (!url.startsWith(primaryBase)) {
        return originalFetch(input, init);
      }

      // ── Failover is already active → route directly to fallback ──────────
      if (failoverActive) {
        return originalFetch(rewriteInput(input, rewrite(url)), init);
      }

      // ── Try primary; on failure switch to fallback ────────────────────────
      try {
        const response = await originalFetch(input, init);

        if (response.status >= 502 && response.status <= 504) {
          // eslint-disable-next-line no-console
          console.warn(
            `[PromptForge] Primary backend returned ${response.status}. ` +
              "Switching to fallback server."
          );
          failoverActive = true;
          try {
            localStorage.setItem(FAILOVER_KEY, "true");
          } catch { /* storage not available */ }

          return originalFetch(rewriteInput(input, rewrite(url)), init);
        }

        return response;
      } catch (err) {
        // eslint-disable-next-line no-console
        console.warn(
          "[PromptForge] Primary backend is unreachable. " +
            "Switching to fallback server.",
          err
        );
        failoverActive = true;
        try {
          localStorage.setItem(FAILOVER_KEY, "true");
        } catch { /* storage not available */ }

        return originalFetch(rewriteInput(input, rewrite(url)), init);
      }
    };

    // ── Background health check — revert when primary recovers ────────────
    const primaryHealthUrl = `${toOrigin(getPrimaryOriginRaw())}/health`;

    const checkPrimary = async () => {
      if (!failoverActive) return;

      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 5000);

        const res = await originalFetch(primaryHealthUrl, {
          method: "GET",
          signal: controller.signal,
        });

        clearTimeout(timer);

        if (res.ok) {
          // eslint-disable-next-line no-console
          console.info(
            "[PromptForge] Primary backend is back online. Reverting to primary."
          );
          failoverActive = false;
          try {
            localStorage.removeItem(FAILOVER_KEY);
          } catch { /* storage not available */ }
        }
      } catch {
        // Primary still down — keep failover active
      }
    };

    setInterval(() => { void checkPrimary(); }, 30_000);
  }
}
