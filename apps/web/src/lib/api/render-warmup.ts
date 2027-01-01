// Only the Render service confirmed for this project is eligible for a new
// warmup. In particular, the old suspended forgerix-cvvp hostname is not.
const CONFIRMED_RENDER_ORIGIN = "https://forgerix.onrender.com";
const SESSION_KEY = "pf_render_warmup_attempted_v1";
const attemptedInDocument = new WeakSet<WarmupWindow>();

type WarmupWindow = Pick<
  Window,
  "document" | "navigator" | "sessionStorage" | "fetch"
>;

function parseApiOrigin(value: string): URL | null {
  try {
    const url = new URL(value);
    return url.username || url.password ? null : url;
  } catch {
    return null;
  }
}

/** A Render fallback must not spin up before an actual request needs it. */
export function isRenderHostedApi(value: string): boolean {
  const url = parseApiOrigin(value);
  return url?.protocol === "https:" && url.hostname.endsWith(".onrender.com");
}

function isRealVisitor(browser: WarmupWindow): boolean {
  const doc = browser.document as Document & { prerendering?: boolean };
  return doc.visibilityState === "visible" && !doc.prerendering &&
    !browser.navigator.webdriver &&
    !/bot\b|crawl|spider|slurp|headlesschrome|lighthouse|facebookexternalhit|whatsapp\/[0-9]/i.test(browser.navigator.userAgent);
}

const checkedPrimary = new WeakSet<WarmupWindow>();
/** One anonymous primary readiness check on entry, only with the confirmed fallback. */
export async function warmFallbackIfPrimaryUnavailable(
  primary: string, fallback: string,
  browser: WarmupWindow | null = typeof window === "undefined" ? null : window,
): Promise<void> {
  const origin = parseApiOrigin(primary);
  if (!browser || origin?.protocol !== "https:" || origin.origin === CONFIRMED_RENDER_ORIGIN ||
      parseApiOrigin(fallback)?.origin !== CONFIRMED_RENDER_ORIGIN || !isRealVisitor(browser) || checkedPrimary.has(browser)) return;
  checkedPrimary.add(browser);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 5000);
  try {
    const response = await browser.fetch(`${origin.origin}/ready`, {
      method: "GET", credentials: "omit", cache: "no-store", redirect: "error",
      referrerPolicy: "no-referrer", signal: controller.signal,
    });
    if ([502, 503, 504].includes(response.status)) warmRenderOrigin(fallback, browser);
  } catch {
    warmRenderOrigin(fallback, browser);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Best-effort, once-per-tab-session liveness warmup of the configured/needed
 * Render API. No SSR, hidden/prerendered documents, known bots, or retries.
 * Browser crawler signals are necessarily best-effort, not a bot detector.
 */
export function warmRenderOrigin(
  value: string,
  browser: WarmupWindow | null = typeof window === "undefined" ? null : window,
): boolean {
  const url = parseApiOrigin(value);
  if (!browser || url?.origin !== CONFIRMED_RENDER_ORIGIN) return false;

  if (!isRealVisitor(browser)) return false;

  if (attemptedInDocument.has(browser)) return false;
  try {
    if (browser.sessionStorage.getItem(SESSION_KEY) === "1") return false;
    browser.sessionStorage.setItem(SESSION_KEY, "1");
  } catch {
    // Blocked browser storage still gets in-document deduplication.
  }
  attemptedInDocument.add(browser);

  try {
    // The API's /alive endpoint does not query Postgres or ping Redis.
    // We don't need to read the response or send credentials/referrer.
    void browser
      .fetch(`${CONFIRMED_RENDER_ORIGIN}/alive`, {
        method: "GET",
        mode: "no-cors",
        credentials: "omit",
        cache: "no-store",
        redirect: "error",
        referrerPolicy: "no-referrer",
      })
      .catch(() => {
        // The actual API client independently handles request failures.
      });
  } catch {
    // A synchronous browser failure is also nonblocking and not retried.
  }
  return true;
}
