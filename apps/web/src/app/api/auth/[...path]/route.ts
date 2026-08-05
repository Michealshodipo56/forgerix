import { NextRequest, NextResponse } from "next/server";

// Re-export dedicated GET for safe passthrough (no origin rewrite needed for reads)
export { GET } from "./get-handler";

type Params = { path: string[] };

/**
 * Proxy POST/PUT/DELETE/PATCH auth requests to the Neon Auth server.
 *
 * Problem: Neon Auth validates the `Origin` header against its trusted-origins
 * list. When the app is deployed to a new domain, the request is rejected with
 * "Invalid origin". This handler rewrites `Origin` to the Neon Auth server's
 * own origin before proxying — that origin is always trusted.
 */
async function proxyAuthRequest(
  request: NextRequest,
  { params }: { params: Promise<Params> },
) {
  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  if (!baseUrl) {
    return NextResponse.json(
      { error: "NEON_AUTH_BASE_URL is not configured" },
      { status: 500 },
    );
  }

  const { path } = await params;
  const upstreamPath = path.join("/");
  const upstreamUrl = new URL(
    `${baseUrl.replace(/\/$/, "")}/${upstreamPath}`,
  );

  // Preserve original query string
  const originalUrl = new URL(request.url);
  upstreamUrl.search = originalUrl.search;

  // Build forwarded headers — rewrite Origin to the Neon Auth origin so
  // better-auth's origin-check middleware always accepts the request.
  const neonOrigin = new URL(baseUrl).origin;
  const headers = new Headers();

  const FORWARDED = [
    "content-type",
    "accept",
    "accept-language",
    "authorization",
    "x-forwarded-for",
    "x-real-ip",
  ] as const;

  for (const key of FORWARDED) {
    const val = request.headers.get(key);
    if (val) headers.set(key, val);
  }

  // Always forward the Neon Auth session cookies
  const cookie = request.headers.get("cookie") ?? "";
  if (cookie) headers.set("cookie", cookie);

  // Rewrite origin — this is the critical fix
  headers.set("origin", neonOrigin);
  headers.set("referer", neonOrigin + "/");

  let body: BodyInit | null = null;
  if (request.method !== "GET" && request.method !== "HEAD") {
    body = await request.text();
  }

  const upstream = await fetch(upstreamUrl.toString(), {
    method: request.method,
    headers,
    body: body ?? undefined,
  });

  // Forward response headers (especially Set-Cookie)
  const responseHeaders = new Headers();
  upstream.headers.forEach((value, key) => {
    responseHeaders.append(key, value);
  });

  const responseBody = await upstream.arrayBuffer();
  return new Response(responseBody, {
    status: upstream.status,
    statusText: upstream.statusText,
    headers: responseHeaders,
  });
}

export const POST = proxyAuthRequest;
export const PUT = proxyAuthRequest;
export const DELETE = proxyAuthRequest;
export const PATCH = proxyAuthRequest;
