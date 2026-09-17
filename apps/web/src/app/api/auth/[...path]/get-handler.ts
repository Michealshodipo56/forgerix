import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/lib/auth/server";

// The local server handler handles OAuth callbacks, get-session, jwks, etc.
// We must NOT proxy callbacks — auth.handler() resolves redirect URLs against
// the web-app origin, keeping the user on forgerix.vercel.app after sign-in.
const { GET: localGET } = auth.handler();

/**
 * Proxy GET /api/auth/token to the Neon Auth server directly.
 *
 * The /token endpoint (Better Auth JWT plugin) verifies the user's session
 * cookie and returns a short-lived JWT. When handled locally via auth.handler(),
 * it was returning 401 in production because the request never reached the real
 * Neon Auth server with the correct cookie.
 *
 * All other GET requests (e.g. callback, get-session, jwks) go to localGET so
 * that OAuth redirects and session lookups work correctly.
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ path: string[] }> },
) {
  const { path } = await context.params;
  const isTokenEndpoint = path.length === 1 && path[0] === "token";

  if (!isTokenEndpoint) {
    // Use the local Neon Auth handler for all non-token GETs
    return localGET(request, context as Parameters<typeof localGET>[1]);
  }

  // ── /token: proxy directly to Neon Auth server with cookies ─────────────
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  if (!baseUrl) {
    return NextResponse.json(
      { error: "NEON_AUTH_BASE_URL is not configured" },
      { status: 500 },
    );
  }

  const upstreamUrl = new URL(`${baseUrl.replace(/\/$/, "")}/token`);
  const originalUrl = new URL(request.url);
  upstreamUrl.search = originalUrl.search;

  const neonOrigin = new URL(baseUrl).origin;
  const headers = new Headers();

  // Forward session cookie so Neon Auth can verify the session and issue a JWT
  const cookie = request.headers.get("cookie") ?? "";
  if (cookie) headers.set("cookie", cookie);

  const authHeader = request.headers.get("authorization");
  if (authHeader) headers.set("authorization", authHeader);

  headers.set("accept", request.headers.get("accept") ?? "application/json");
  headers.set("origin", neonOrigin);
  headers.set("referer", neonOrigin + "/");

  const upstream = await fetch(upstreamUrl.toString(), {
    method: "GET",
    headers,
    cache: "no-store",
  });

  const responseHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    // Don't forward Set-Cookie from the token endpoint — the session cookie
    // is already set; forwarding it again could reset it unexpectedly.
    if (key.toLowerCase() === "set-cookie") return;
    responseHeaders.append(key, value);
  });
  responseHeaders.set("Cache-Control", "no-store");

  const responseBody = await upstream.arrayBuffer();
  return new Response(responseBody, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}
