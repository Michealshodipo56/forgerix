import { NextRequest, NextResponse } from "next/server";

/**
 * Proxy GET auth requests to the Neon Auth server, forwarding session cookies.
 *
 * Previously this used `auth.handler()` (local processing), which failed in
 * production for token/JWT requests because the session cookie lookup wasn't
 * working correctly. Proxying directly ensures cookies reach the Neon server.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ path: string[] }> },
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
  const upstreamUrl = new URL(`${baseUrl.replace(/\/$/, "")}/${upstreamPath}`);

  // Preserve original query string
  const originalUrl = new URL(request.url);
  upstreamUrl.search = originalUrl.search;

  const neonOrigin = new URL(baseUrl).origin;
  const headers = new Headers();

  // Forward read-safe headers
  const FORWARDED = ["accept", "accept-language", "authorization"] as const;
  for (const key of FORWARDED) {
    const val = request.headers.get(key);
    if (val) headers.set(key, val);
  }

  // CRITICAL: forward session cookies so Neon Auth can verify the session
  const cookie = request.headers.get("cookie") ?? "";
  if (cookie) headers.set("cookie", cookie);

  // Neon Auth needs to know the referrer origin for CSRF checks
  headers.set("origin", neonOrigin);
  headers.set("referer", neonOrigin + "/");

  const upstream = await fetch(upstreamUrl.toString(), {
    method: "GET",
    headers,
  });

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
