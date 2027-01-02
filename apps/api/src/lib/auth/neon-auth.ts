import type { FastifyInstance, FastifyRequest } from "fastify";
import { createRemoteJWKSet, jwtVerify } from "jose";

/**
 * Neon Auth (Managed Better Auth) token verification.
 *
 * The web app authenticates users via Neon Auth and forwards the resulting
 * access token (a JWT) to this API as `Authorization: Bearer <token>`. We verify
 * that token against Neon Auth's published JWKS. The `sub` claim is the user id —
 * identical to `neon_auth.users_sync.id`, this system's single identity key.
 *
 * Configuration (API environment):
 *   NEON_AUTH_BASE_URL     – required; e.g.
 *                            https://<ep>.neonauth.<region>.aws.neon.tech/neondb/auth
 *   NEON_AUTH_JWKS_URL      – optional override of the JWKS document URL
 *                            (defaults to `${NEON_AUTH_BASE_URL}/.well-known/jwks.json`)
 *   NEON_AUTH_JWT_ISSUER    – optional; if set, the token `iss` must match
 *   NEON_AUTH_JWT_AUDIENCE  – optional; if set, the token `aud` must match
 *
 * Signature (against the trusted JWKS) and expiry are always enforced; only Neon
 * Auth's private key can mint a token this JWKS accepts. Issuer/audience are
 * optional defense-in-depth, enabled by setting the corresponding env vars.
 *
 * NOTE: The JWKS endpoint is at /.well-known/jwks.json — NOT /jwt (which 404s).
 */

const BASE_URL = (process.env.NEON_AUTH_BASE_URL || "").replace(/\/+$/, "");
// Neon Auth serves its JWKS from the standard /.well-known/jwks.json path.
// (The /jwt path returns 404 — confirmed against the live Neon Auth endpoint.)
const JWKS_URL =
  process.env.NEON_AUTH_JWKS_URL ||
  (BASE_URL ? `${BASE_URL}/.well-known/jwks.json` : "");
const ISSUER = process.env.NEON_AUTH_JWT_ISSUER || undefined;
const AUDIENCE = process.env.NEON_AUTH_JWT_AUDIENCE || undefined;

export interface NeonAuthUser {
  sub: string;
  email?: string;
  name?: string;
}

let jwksCache: ReturnType<typeof createRemoteJWKSet> | null = null;

function getJwks() {
  if (!JWKS_URL) {
    throw new Error(
      "Neon Auth is not configured: set NEON_AUTH_BASE_URL (or NEON_AUTH_JWKS_URL) in the API environment.",
    );
  }
  if (!jwksCache) {
    jwksCache = createRemoteJWKSet(new URL(JWKS_URL));
  }
  return jwksCache;
}

/** Verify a Neon Auth access token and return the identity claims. Throws on any failure. */
export async function verifyNeonAuthToken(token: string): Promise<NeonAuthUser> {
  const { payload } = await jwtVerify(token, getJwks(), {
    requiredClaims: ["sub", "exp"],
    ...(ISSUER ? { issuer: ISSUER } : {}),
    ...(AUDIENCE ? { audience: AUDIENCE } : {}),
  });

  if (!payload.sub) {
    throw new Error("Token is missing the `sub` (user id) claim");
  }

  const name = (payload as Record<string, unknown>).name;
  return {
    sub: payload.sub,
    email: typeof payload.email === "string" ? payload.email : undefined,
    name: typeof name === "string" ? name : undefined,
  };
}

function extractBearerToken(request: FastifyRequest): string | null {
  const header = request.headers.authorization;
  if (!header) return null;
  const match = /^Bearer\s+(.+)$/i.exec(header.trim());
  return match ? match[1].trim() : null;
}

/**
 * Installs the Neon Auth verification layer, replacing @fastify/jwt. Provides
 * `request.jwtVerify()` (verifies the bearer token, populates `request.user`,
 * throws on failure) so existing route handlers keep working unchanged.
 */
export function registerNeonAuth(server: FastifyInstance): void {
  server.decorateRequest("user", null);

  server.decorateRequest(
    "jwtVerify",
    async function (this: FastifyRequest): Promise<NeonAuthUser> {
      const token = extractBearerToken(this);
      if (!token) {
        throw new Error("Missing bearer token");
      }
      const user = await verifyNeonAuthToken(token);
      (this as unknown as { user: NeonAuthUser }).user = user;
      return user;
    },
  );
}

declare module "fastify" {
  interface FastifyRequest {
    jwtVerify(): Promise<NeonAuthUser>;
    user: NeonAuthUser;
  }
}
