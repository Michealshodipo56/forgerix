import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import test from "node:test";

import {
  isRenderHostedApi,
  warmRenderOrigin,
  warmFallbackIfPrimaryUnavailable,
} from "../src/lib/api/render-warmup.ts";

const render = "https://forgerix.onrender.com";
const stale = "https://forgerix-cvvp.onrender.com";
const oracle = "https://forgerix-api.example.test";
const makeStorage = () => {
  const map = new Map();
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => map.set(key, value),
    removeItem: (key) => map.delete(key),
  };
};

function mockBrowser({
  storage = makeStorage(),
  visibility = "visible",
  prerendering = false,
  userAgent = "Mozilla/5.0 Chrome/142.0.0.0",
  webdriver = false,
  handler = () => Promise.resolve(new Response("{}", { status: 200 })),
} = {}) {
  const requests = [];
  return {
    requests,
    document: { visibilityState: visibility, prerendering },
    navigator: { userAgent, webdriver },
    sessionStorage: storage,
    localStorage: makeStorage(),
    location: { hostname: "forgerix.vercel.app" },
    fetch(input, init) {
      const url = typeof input === "string" ? input : input.url;
      requests.push({ url, init });
      return handler(url, init);
    },
  };
}

test("warmup is restricted to the confirmed Render origin", () => {
  const browser = mockBrowser();
  assert.equal(warmRenderOrigin(render, null), false);
  for (const url of [
    oracle,
    stale,
    "not a URL",
    "https://forgerix.onrender.com.evil.test",
    "https://user:pw@forgerix.onrender.com",
    "http://forgerix.onrender.com",
    "https://other.onrender.com",
  ]) {
    assert.equal(warmRenderOrigin(url, browser), false, url);
  }
  assert.equal(browser.requests.length, 0);
  assert.equal(isRenderHostedApi(stale), true);
  assert.equal(isRenderHostedApi(render), true);
  assert.equal(isRenderHostedApi(oracle), false);
});

test("a configured visible Render primary receives one anonymous /alive request", () => {
  const browser = mockBrowser();
  assert.equal(warmRenderOrigin(render + "/api/v1", browser), true);
  assert.equal(warmRenderOrigin(render, browser), false);
  assert.deepEqual(browser.requests, [
    {
      url: render + "/alive",
      init: {
        method: "GET",
        mode: "no-cors",
        credentials: "omit",
        cache: "no-store",
        redirect: "error",
        referrerPolicy: "no-referrer",
      },
    },
  ]);
  const afterReload = mockBrowser({ storage: browser.sessionStorage });
  assert.equal(warmRenderOrigin(render, afterReload), false);
  assert.equal(afterReload.requests.length, 0);
});

test("hidden/prerendered tabs defer and known crawlers/automation do not warm", () => {
  const hidden = mockBrowser({ visibility: "hidden" });
  assert.equal(warmRenderOrigin(render, hidden), false);
  hidden.document.visibilityState = "visible";
  assert.equal(warmRenderOrigin(render, hidden), true);
  const prerender = mockBrowser({ prerendering: true });
  assert.equal(warmRenderOrigin(render, prerender), false);
  prerender.document.prerendering = false;
  assert.equal(warmRenderOrigin(render, prerender), true);

  for (const browser of [
    mockBrowser({ userAgent: "Googlebot/2.1" }),
    mockBrowser({ userAgent: "HeadlessChrome" }),
    mockBrowser({ webdriver: true }),
  ]) {
    assert.equal(warmRenderOrigin(render, browser), false);
    assert.equal(browser.requests.length, 0);
  }
});

test("failure and unavailable storage are nonblocking and not retried", async () => {
  for (const handler of [
    () => Promise.reject(new Error("network unavailable")),
    () => {
      throw new Error("synchronous fetch failure");
    },
  ]) {
    const browser = mockBrowser({
      handler,
      storage: {
        getItem() {
          throw new Error("blocked");
        },
      },
    });
    assert.equal(warmRenderOrigin(render, browser), true);
    assert.equal(warmRenderOrigin(render, browser), false);
    assert.equal(browser.requests.length, 1);
  }
  await Promise.resolve();
});

// Resolve the app's extensionless TS import under Node's native TS test runner.
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    return nextResolve(
      specifier === "./render-warmup" &&
        context.parentURL?.includes("/base-url.ts")
        ? "./render-warmup.ts"
        : specifier,
      context,
    );
  },
});

let importId = 0;
async function exerciseApiConfig(primary, fallback, browser, exercise) {
  const originalWindow = globalThis.window;
  const originalInterval = globalThis.setInterval;
  const environment = Object.fromEntries(
    ["NODE_ENV", "NEXT_PUBLIC_API_URL", "NEXT_PUBLIC_FALLBACK_API_URL"].map(
      (key) => [key, process.env[key]],
    ),
  );
  try {
    globalThis.window = browser;
    globalThis.setInterval = (callback) => { browser.recoveryCheck = callback; return 0; }; // mock the existing recovery interval
    process.env.NODE_ENV = "production";
    process.env.NEXT_PUBLIC_API_URL = primary;
    process.env.NEXT_PUBLIC_FALLBACK_API_URL = fallback;
    const module = await import(
      `../src/lib/api/base-url.ts?test=${++importId}`
    );
    await exercise(module);
  } finally {
    if (originalWindow === undefined) delete globalThis.window;
    else globalThis.window = originalWindow;
    globalThis.setInterval = originalInterval;
    for (const [key, value] of Object.entries(environment)) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  }
}

test("Oracle healthy: the actual interceptor and primary warmup send no Render requests", async () => {
  const browser = mockBrowser();
  await exerciseApiConfig(
    oracle + "/api/v1",
    render,
    browser,
    async ({ getApiOrigin, getApiBaseUrl }) => {
      assert.equal(getApiOrigin(), oracle);
      assert.equal(warmRenderOrigin(getApiOrigin()), false);
      assert.equal(browser.requests.length, 0);
      const result = await browser.fetch(getApiBaseUrl() + "/projects");
      assert.equal(result.status, 200);
      assert.deepEqual(
        browser.requests.map(({ url }) => url),
        [oracle + "/api/v1/projects"],
      );
    },
  );
});

test("actual primary failure: one /alive plus necessary health check before fallback routing", async () => {
  const browser = mockBrowser({
    handler: (url) =>
      Promise.resolve(
        new Response("{}", { status: url.startsWith(oracle) ? 503 : 200 }),
      ),
  });
  await exerciseApiConfig(
    oracle,
    render,
    browser,
    async ({ getApiBaseUrl }) => {
      assert.equal(browser.requests.length, 0);
      const result = await browser.fetch(getApiBaseUrl() + "/projects");
      assert.equal(result.status, 200);
      assert.deepEqual(
        browser.requests.map(({ url }) => url),
        [
          oracle + "/api/v1/projects",
          render + "/alive",
          render + "/health",
          render + "/api/v1/projects",
        ],
      );
      await browser.fetch(getApiBaseUrl() + "/projects");
      assert.equal(
        browser.requests.filter(({ url }) => url === render + "/alive").length,
        1,
      );
      assert.equal(
        browser.requests.filter(({ url }) => url === render + "/health").length,
        1,
      );
    },
  );
});

test("the current stale fallback is not eagerly probed or newly warmed", async () => {
  const browser = mockBrowser({
    handler: (url) =>
      Promise.resolve(
        new Response("{}", {
          status: url.startsWith(oracle) || url.startsWith(stale) ? 503 : 200,
        }),
      ),
  });
  await exerciseApiConfig(oracle, stale, browser, async ({ getApiBaseUrl }) => {
    assert.equal(browser.requests.length, 0);
    assert.equal(
      (await browser.fetch(getApiBaseUrl() + "/projects")).status,
      503,
    );
    // Existing readiness check only after an actual primary request failed.
    assert.deepEqual(
      browser.requests.map(({ url }) => url),
      [oracle + "/api/v1/projects", stale + "/health"],
    );
  });
});

test("readiness rejection still prevents fallback routing", async () => {
  const browser = mockBrowser({
    handler: (url) =>
      Promise.resolve(
        new Response("{}", {
          status:
            url.startsWith(oracle) || url === render + "/health" ? 503 : 200,
        }),
      ),
  });
  await exerciseApiConfig(
    oracle,
    render,
    browser,
    async ({ getApiBaseUrl }) => {
      assert.equal(
        (await browser.fetch(getApiBaseUrl() + "/projects")).status,
        503,
      );
      assert.deepEqual(
        browser.requests.map(({ url }) => url),
        [oracle + "/api/v1/projects", render + "/alive", render + "/health"],
      );
    },
  );
});

test("Render cold start gets one bounded 75-second readiness window", async () => {
  const originalTimeout = globalThis.setTimeout;
  const delays = [];
  const browser = mockBrowser({
    handler: (url) => Promise.resolve(new Response("{}", { status: url.startsWith(oracle) ? 503 : 200 })),
  });
  try {
    globalThis.setTimeout = (handler, delay, ...args) => {
      delays.push(delay);
      return originalTimeout(handler, delay, ...args);
    };
    await exerciseApiConfig(oracle, render, browser, async ({ getApiBaseUrl }) => {
      assert.equal((await browser.fetch(getApiBaseUrl() + "/projects")).status, 200);
      assert.deepEqual(delays, [75_000]);
      assert.equal(browser.requests.filter(({url}) => url === render + "/health").length, 1);
    });
  } finally {
    globalThis.setTimeout = originalTimeout;
  }
});

test("visitor entry probes Oracle once, warms Render only if unavailable", async () => {
  for (const status of [200, 503]) {
    const browser = mockBrowser({ handler: url => Promise.resolve(new Response("{}", { status: url.startsWith(oracle) ? status : 200 })) });
    await warmFallbackIfPrimaryUnavailable(oracle, render, browser);
    await warmFallbackIfPrimaryUnavailable(oracle, render, browser);
    assert.deepEqual(browser.requests.map(r => r.url), status === 200 ? [oracle + "/ready"] : [oracle + "/ready", render + "/alive"]);
    assert.equal(browser.requests[0].init.credentials, "omit");
  }
  for (const browser of [mockBrowser({visibility: "hidden"}), mockBrowser({webdriver: true})]) {
    await warmFallbackIfPrimaryUnavailable(oracle, render, browser);
    assert.equal(browser.requests.length, 0);
  }
});

test.after(() => hooks.deregister());


test("a partial repository response on active fallback is returned without replaying the write", async () => {
  const partial = { success: false, error: "Repository upload incomplete", repositoryUrl: "https://github.com/fixture/repo" };
  const browser = mockBrowser({ handler: (url, init) => Promise.resolve(
    init?.method === "POST" ? Response.json(partial, { status: 502 }) : new Response("{}", { status: url.startsWith(oracle) ? 503 : 200 }),
  ) });
  await exerciseApiConfig(oracle, render, browser, async ({ getApiBaseUrl }) => {
    assert.equal((await browser.fetch(getApiBaseUrl() + "/projects")).status, 200);
    const response = await browser.fetch(getApiBaseUrl() + "/projects/fixture/export/repository", { method: "POST", body: "{}" });
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), partial);
    assert.deepEqual(browser.requests.filter(({ init }) => init?.method === "POST").map(({ url }) => url), [render + "/api/v1/projects/fixture/export/repository"]);
  });
});

test("an application error on the primary also never replays any dispatched mutation", async () => {
  const browser = mockBrowser({ handler: (_url, init) => Promise.resolve(init?.method === "PATCH" ? Response.json({ error: "synthetic application error" }, { status: 502 }) : new Response("{}")) });
  await exerciseApiConfig(oracle, render, browser, async ({ getApiBaseUrl }) => {
    await browser.fetch(getApiBaseUrl() + "/projects");
    assert.equal((await browser.fetch(getApiBaseUrl() + "/projects/fixture", { method: "PATCH", body: "{}" })).status, 502);
    assert.deepEqual(browser.requests.map(({ url }) => url), [oracle + "/api/v1/projects", oracle + "/api/v1/projects/fixture"]);
  });
});

test("a first mutation safely chooses the fallback before dispatch, without an attempted primary mutation", async () => {
  const browser = mockBrowser({ handler: (url) => Promise.resolve(new Response("{}", { status: url.startsWith(oracle) ? 503 : 200 })) });
  await exerciseApiConfig(oracle, render, browser, async ({ getApiBaseUrl }) => {
    assert.equal((await browser.fetch(getApiBaseUrl() + "/projects", { method: "POST", body: "{}" })).status, 200);
    assert.deepEqual(browser.requests.map(({ url }) => url), [oracle + "/health", render + "/alive", render + "/health", render + "/api/v1/projects"]);
    assert.deepEqual(browser.requests.filter(({ init }) => init?.method === "POST").map(({ url }) => url), [render + "/api/v1/projects"]);
    await browser.fetch(getApiBaseUrl() + "/projects/fixture", { method: "DELETE" });
    assert.equal(browser.requests.filter(({ url }) => url === render + "/health").length, 1);
  });
});

test("ambiguous primary or fallback transport errors never resend the mutation", async () => {
  for (const primaryHealthy of [true, false]) {
    const browser = mockBrowser({ handler: (url, init) => init?.method === "POST"
      ? Promise.reject(new TypeError("synthetic network failure after write"))
      : Promise.resolve(new Response("{}", { status: !primaryHealthy && url.startsWith(oracle) ? 503 : 200 })) });
    await exerciseApiConfig(oracle, render, browser, async ({ getApiBaseUrl }) => {
      await browser.fetch(getApiBaseUrl() + "/projects");
      await assert.rejects(browser.fetch(getApiBaseUrl() + "/projects", { method: "POST", body: "{}" }), /Check whether it was saved/);
      assert.deepEqual(browser.requests.filter(({ init }) => init?.method === "POST").map(({ url }) => url), [(primaryHealthy ? oracle : render) + "/api/v1/projects"]);
    });
  }
});

test("an aborted write does not probe either host or send a mutation", async () => {
  const browser = mockBrowser();
  await exerciseApiConfig(oracle, render, browser, async ({ getApiBaseUrl }) => {
    const controller = new AbortController(); controller.abort();
    await assert.rejects(browser.fetch(getApiBaseUrl() + "/projects", { method: "POST", signal: controller.signal }), { name: "AbortError" });
    assert.equal(browser.requests.length, 0);
  });
});


test("a healthy unknown primary is probed once before writes and does not wake Render", async () => {
  const browser = mockBrowser();
  await exerciseApiConfig(oracle, render, browser, async ({ getApiBaseUrl }) => {
    await browser.fetch(getApiBaseUrl() + "/projects", { method: "POST", body: "{}" });
    await browser.fetch(getApiBaseUrl() + "/projects/fixture", { method: "PATCH", body: "{}" });
    assert.deepEqual(browser.requests.map(({ url }) => url), [oracle + "/health", oracle + "/api/v1/projects", oracle + "/api/v1/projects/fixture"]);
  });
});

test("the existing recovery probe returns subsequent writes to Oracle without a new Render wakeup", async () => {
  let primaryHealthy = false;
  const browser = mockBrowser({ handler: (url) => Promise.resolve(new Response("{}", { status: url.startsWith(oracle) && !primaryHealthy ? 503 : 200 })) });
  await exerciseApiConfig(oracle, render, browser, async ({ getApiBaseUrl }) => {
    await browser.fetch(getApiBaseUrl() + "/projects");
    await browser.fetch(getApiBaseUrl() + "/projects/fixture", { method: "PATCH", body: "{}" });
    primaryHealthy = true;
    browser.recoveryCheck();
    await new Promise(resolve => setTimeout(resolve, 0));
    await browser.fetch(getApiBaseUrl() + "/projects/fixture", { method: "PATCH", body: "{}" });
    assert.deepEqual(browser.requests.filter(({ init }) => init?.method === "PATCH").map(({ url }) => url), [render + "/api/v1/projects/fixture", oracle + "/api/v1/projects/fixture"]);
    assert.equal(browser.requests.filter(({ url }) => url === render + "/alive").length, 1);
    assert.equal(browser.requests.filter(({ url }) => url === oracle + "/health").length, 1);
  });
});

test("an infrastructure gateway response after dispatch reports uncertainty and sends no second write", async () => {
  for (const primaryHealthy of [true, false]) {
    const browser = mockBrowser({ handler: (url, init) => Promise.resolve(
      init?.method === "POST" ? new Response("Bad Gateway", { status: 502 }) : new Response("{}", { status: !primaryHealthy && url.startsWith(oracle) ? 503 : 200 }),
    ) });
    await exerciseApiConfig(oracle, render, browser, async ({ getApiBaseUrl }) => {
      await browser.fetch(getApiBaseUrl() + "/projects");
      await assert.rejects(browser.fetch(getApiBaseUrl() + "/projects", { method: "POST", body: "{}" }), /Check whether it was saved/);
      assert.deepEqual(browser.requests.filter(({ init }) => init?.method === "POST").map(({ url }) => url), [(primaryHealthy ? oracle : render) + "/api/v1/projects"]);
    });
  }
});


test("both hosts unavailable rejects before dispatch and explicitly says no change was submitted", async () => {
  const browser = mockBrowser({ handler: () => Promise.resolve(new Response("{}", { status: 503 })) });
  await exerciseApiConfig(oracle, render, browser, async ({ getApiBaseUrl, MutationNoHostError }) => {
    await assert.rejects(browser.fetch(getApiBaseUrl() + "/projects", { method: "POST", body: "{}" }), MutationNoHostError);
    assert.equal(browser.requests.filter(({ init }) => init?.method === "POST").length, 0);
  });
});
