import { createLocalJWKSet, exportJWK, generateKeyPair, SignJWT, type JWTVerifyGetKey } from "jose";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ getKey: undefined as JWTVerifyGetKey | undefined }));
vi.mock("jose", async importOriginal => ({
  ...await importOriginal<typeof import("jose")>(),
  createRemoteJWKSet: () => {
    if (!state.getKey) throw new Error("Test key not ready");
    return state.getKey;
  },
}));

const issuer = "https://test-auth.example";
const audience = "test-api";

beforeEach(() => {
  vi.resetModules();
  vi.stubEnv("NEON_AUTH_BASE_URL", issuer);
  vi.stubEnv("NEON_AUTH_JWKS_URL", issuer + "/jwks");
  vi.stubEnv("NEON_AUTH_JWT_ISSUER", issuer);
  vi.stubEnv("NEON_AUTH_JWT_AUDIENCE", audience);
});
afterEach(() => vi.unstubAllEnvs());

it("requires a valid trusted, unexpired Neon JWT with subject, issuer and audience", async () => {
  const { publicKey, privateKey } = await generateKeyPair("EdDSA");
  state.getKey = createLocalJWKSet({ keys: [{ ...await exportJWK(publicKey), kid: "synthetic-neon-key", alg: "EdDSA" }] });
  const { verifyNeonAuthToken } = await import("./neon-auth");
  const base = () => new SignJWT({}).setProtectedHeader({ alg: "EdDSA", kid: "synthetic-neon-key" })
    .setIssuer(issuer).setAudience(audience).setIssuedAt();
  const valid = await base().setSubject("synthetic-user").setExpirationTime("5m").sign(privateKey);
  expect(await verifyNeonAuthToken(valid)).toMatchObject({ sub: "synthetic-user" });
  await expect(verifyNeonAuthToken(await base().setSubject("synthetic-user").sign(privateKey))).rejects.toThrow();
  await expect(verifyNeonAuthToken(await base().setSubject("synthetic-user").setExpirationTime("1s ago").sign(privateKey))).rejects.toThrow();
  await expect(verifyNeonAuthToken(await base().setExpirationTime("5m").sign(privateKey))).rejects.toThrow();
  await expect(verifyNeonAuthToken(await base().setSubject("synthetic-user").setAudience("different").setExpirationTime("5m").sign(privateKey))).rejects.toThrow();
  const wrong = await generateKeyPair("EdDSA");
  await expect(verifyNeonAuthToken(await base().setSubject("synthetic-user").setExpirationTime("5m").sign(wrong.privateKey))).rejects.toThrow();
});
