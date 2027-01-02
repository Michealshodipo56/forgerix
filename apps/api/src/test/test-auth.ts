/**
 * Test-only signed JWT helper using the same JOSE library as production
 * verification. Production Neon credentials are never accessed. This removes
 * the old, unused-in-production Fastify JWT plugin and its vulnerable parser.
 */
import type { FastifyInstance, FastifyRequest } from "fastify";
import { SignJWT, jwtVerify } from "jose";

const key = new TextEncoder().encode("forgerix-isolated-test-only-hs256-key-never-production");
const issuer = "forgerix-test-only";
const audience = "forgerix-test-api";

export function registerTestJwt(server: FastifyInstance): void {
  server.decorateRequest("user", null);
  server.decorateRequest("jwtVerify", async function (this: FastifyRequest) {
    const token = this.headers.authorization?.match(/^Bearer\s+([^\s]+)$/i)?.[1];
    if (!token) throw new Error("Missing test bearer token");
    const { payload } = await jwtVerify(token, key, {
      algorithms: ["HS256"], issuer, audience, requiredClaims: ["sub", "exp"],
    });
    if (!payload.sub) throw new Error("Missing test identity");
    const user = { sub: payload.sub };
    this.user = user;
    return user;
  });
}

export function signTestJwt(sub: string): Promise<string> {
  return new SignJWT({}).setProtectedHeader({ alg: "HS256" })
    .setSubject(sub).setIssuer(issuer).setAudience(audience)
    .setIssuedAt().setExpirationTime("5m").sign(key);
}
