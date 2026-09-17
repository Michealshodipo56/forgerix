import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { createServer } from "node:http";
import { once } from "node:events";

const webPort = 3222;
const authPort = 3223;
const webOrigin = `http://127.0.0.1:${webPort}`;
const authOrigin = `http://127.0.0.1:${authPort}`;
const sessionCookie = "__Secure-neon-auth.session_token";
const cacheCookie = "__Secure-neon-auth.local.session_data";
const now = new Date().toISOString();
const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();

const user = {
  id: "smoke-user",
  email: "smoke@example.invalid",
  name: "Smoke Test",
  emailVerified: true,
  createdAt: now,
  updatedAt: now,
};
const session = {
  id: "smoke-session",
  userId: user.id,
  token: "smoke-session",
  createdAt: now,
  updatedAt: now,
  expiresAt,
};

const authServer = createServer((request, response) => {
  const url = new URL(request.url ?? "/", authOrigin);
  response.setHeader("Content-Type", "application/json");

  if (url.pathname.endsWith("/sign-in/email")) {
    response.setHeader(
      "Set-Cookie",
      `${sessionCookie}=smoke-session; Path=/; Max-Age=3600; HttpOnly; Secure; SameSite=Lax`,
    );
    response.end(JSON.stringify({ user, session }));
    return;
  }

  if (url.pathname.endsWith("/sign-out")) {
    response.setHeader(
      "Set-Cookie",
      `${sessionCookie}=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=Lax`,
    );
    response.end(JSON.stringify({ success: true }));
    return;
  }

  if (url.pathname.endsWith("/get-session")) {
    const valid = request.headers.cookie?.includes(`${sessionCookie}=smoke-session`);
    response.end(JSON.stringify(valid ? { user, session } : { user: null, session: null }));
    return;
  }

  response.statusCode = 404;
  response.end(JSON.stringify({ error: "Not found" }));
});

function updateCookies(jar, response) {
  for (const header of response.headers.getSetCookie()) {
    const [pair] = header.split(";");
    const separator = pair.indexOf("=");
    const name = pair.slice(0, separator);
    const value = pair.slice(separator + 1);
    if (/max-age=0(?:;|$)/i.test(header)) jar.delete(name);
    else jar.set(name, value);
  }
}

async function request(path, jar = new Map(), options = {}) {
  const headers = new Headers(options.headers);
  if (jar.size) {
    headers.set("cookie", [...jar].map(([name, value]) => `${name}=${value}`).join("; "));
  }
  const response = await fetch(`${webOrigin}${path}`, {
    ...options,
    headers,
    redirect: "manual",
  });
  updateCookies(jar, response);
  return response;
}

async function waitForWeb() {
  for (let attempt = 0; attempt < 50; attempt++) {
    try {
      const response = await fetch(`${webOrigin}/`, { redirect: "manual" });
      if (response.ok) return;
    } catch {
      // The server has not started yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error("Web server did not start");
}

await new Promise((resolve) => authServer.listen(authPort, "127.0.0.1", resolve));
const web = spawn("node", ["node_modules/next/dist/bin/next", "dev", "-p", String(webPort), "-H", "127.0.0.1"], {
  cwd: new URL("..", import.meta.url).pathname,
  env: {
    ...process.env,
    NEON_AUTH_BASE_URL: authOrigin,
    NEON_AUTH_COOKIE_SECRET: "local-smoke-test-cookie-secret-32-characters",
  },
  stdio: "ignore",
});

try {
  await waitForWeb();
  const jar = new Map();

  assert.equal((await request("/", jar)).status, 200, "landing remains public");
  assert.equal((await request("/dashboard", jar)).status, 307, "unauthenticated dashboard redirects");
  assert.equal((await request("/dashboard/projects/new", jar)).status, 307, "protected sub-route redirects");

  const crossSite = await request("/api/auth/sign-in/email", jar, {
    method: "POST",
    headers: { origin: "https://attacker.example", "content-type": "application/json" },
    body: JSON.stringify({ email: user.email, password: "not-a-real-password" }),
  });
  assert.equal(crossSite.status, 403, "cross-site auth mutation is blocked");

  const signedIn = await request("/api/auth/sign-in/email", jar, {
    method: "POST",
    headers: { origin: webOrigin, "content-type": "application/json" },
    body: JSON.stringify({ email: user.email, password: "not-a-real-password" }),
  });
  assert.equal(signedIn.status, 200, `provider sign-in succeeds: ${await signedIn.text()}`);
  assert.ok(jar.has(sessionCookie), "provider session cookie is set");
  assert.ok(jar.has(cacheCookie), "provider signed session cache is minted");
  assert.ok(signedIn.headers.getSetCookie().every((cookie) => /HttpOnly; Secure; SameSite=Lax/i.test(cookie)));

  assert.equal((await request("/dashboard", jar)).status, 200, "login opens dashboard");
  assert.equal((await request("/dashboard", jar)).status, 200, "refresh preserves session");
  assert.equal((await request("/", jar)).status, 200, "authenticated user can view landing");

  const restoredJar = new Map(jar);
  assert.equal((await request("/dashboard/projects/new", restoredJar)).status, 200, "new browser process restores cookie session");

  const invalidJar = new Map([[sessionCookie, "invalid-session"]]);
  assert.equal((await request("/dashboard", invalidJar)).status, 307, "invalid session redirects");

  const signedOut = await request("/api/auth/sign-out", jar, {
    method: "POST",
    headers: { origin: webOrigin, "content-type": "application/json" },
    body: "{}",
  });
  assert.equal(signedOut.status, 200, "provider logout succeeds");
  assert.ok(!jar.has(sessionCookie), "provider session cookie is deleted");
  assert.ok(!jar.has(cacheCookie), "provider session cache is deleted");
  assert.equal((await request("/dashboard", jar)).status, 307, "logout blocks dashboard and browser-back requests");

  process.stdout.write("Auth session smoke test passed.\n");
  if (process.env.AUTH_SMOKE_HOLD === "1") {
    process.stdout.write(`Mock auth app ready at ${webOrigin}\n`);
    await new Promise((resolve) => {
      process.once("SIGINT", resolve);
      process.once("SIGTERM", resolve);
    });
  }
} finally {
  web.kill("SIGTERM");
  if (web.exitCode === null) await once(web, "exit").catch(() => {});
  authServer.close();
}
