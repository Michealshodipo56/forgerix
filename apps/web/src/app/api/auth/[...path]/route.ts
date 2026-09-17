import { NextRequest, NextResponse } from "next/server";

import { auth } from "@/lib/auth/server";

export { GET } from "./get-handler";

// The provider handler normalizes session cookies and mints its signed
// session-data cookie. A raw fetch proxy bypasses both of those steps.
const handler = auth.handler();
type AuthContext = Parameters<typeof handler.POST>[1];

async function handleMutation(request: NextRequest, context: AuthContext) {
  // Validate the browser origin before adapting it for Neon's trusted-origin
  // check. Cross-site requests must never benefit from the origin rewrite.
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  const scheme = request.headers.get("x-forwarded-proto") ?? new URL(request.url).protocol.slice(0, -1);
  if (!origin || !host || origin !== `${scheme}://${host}`) {
    return NextResponse.json({ error: "Invalid origin" }, { status: 403 });
  }

  const baseUrl = process.env.NEON_AUTH_BASE_URL;
  if (!baseUrl) {
    return NextResponse.json({ error: "Neon Auth is not configured" }, { status: 500 });
  }

  const trustedOrigin = new URL(baseUrl).origin;
  const headers = new Headers(request.headers);
  headers.set("origin", trustedOrigin);
  headers.set("referer", `${trustedOrigin}/`);

  const providerRequest = new Request(request.url, {
    method: request.method,
    headers,
    body: await request.arrayBuffer(),
  });

  const method = request.method as "POST" | "PUT" | "PATCH" | "DELETE";
  return handler[method](providerRequest, context);
}

export const POST = handleMutation;
export const PUT = handleMutation;
export const DELETE = handleMutation;
export const PATCH = handleMutation;
