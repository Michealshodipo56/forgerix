import { afterEach, describe, expect, it, vi } from "vitest";

import { openProviderKey, providerEncryptionKey, providerWriteKey, openConfiguredProviderKey, sealProviderKey } from "./provider-key-encryption";

const key = Buffer.alloc(32, 7);
const credential = "synthetic-provider-key";

describe("provider-key encryption compatibility", () => {
  afterEach(() => vi.unstubAllEnvs());
  it("decodes existing legacy base64 without needing a shared secret", () => {
    const legacy = Buffer.from(credential).toString("base64");
    expect(openProviderKey(null, "user-a", "openrouter", legacy)).toBe(credential);
  });

  it("uses authenticated, randomized ciphertext scoped to user and provider", () => {
    const encoded = sealProviderKey(key, "user-a", "openrouter", credential);
    expect(encoded).toMatch(/^v1\./);
    expect(encoded).not.toContain(credential);
    expect(encoded).not.toBe(sealProviderKey(key, "user-a", "openrouter", credential));
    expect(openProviderKey(key, "user-a", "openrouter", encoded)).toBe(credential);
    expect(() => openProviderKey(key, "user-b", "openrouter", encoded)).toThrow();
    expect(() => openProviderKey(key, "user-a", "openai", encoded)).toThrow();
    expect(() => openProviderKey(null, "user-a", "openrouter", encoded)).toThrow();
    expect(() => openProviderKey(Buffer.alloc(32, 1), "user-a", "openrouter", encoded)).toThrow();
  });

  it("does not activate v1 writes before coordinated failover rollout and never downgrades a v1 row", () => {
    vi.stubEnv("SETTINGS_ENCRYPTION_KEY", "ab".repeat(32));
    vi.stubEnv("SETTINGS_ENCRYPTION_WRITE_V1", "false");
    expect(providerWriteKey()).toBeNull();
    expect(providerWriteKey("v1.existing")).toHaveLength(32);
    vi.stubEnv("SETTINGS_ENCRYPTION_WRITE_V1", "true");
    expect(providerWriteKey()).toHaveLength(32);
    vi.stubEnv("SETTINGS_ENCRYPTION_KEY", "");
    expect(() => providerWriteKey()).toThrow();
    expect(() => providerWriteKey("v1.existing")).toThrow();
    expect(openConfiguredProviderKey("user-a", "openrouter", Buffer.from(credential).toString("base64"))).toBe(credential);
  });

  it("rejects invalid configured secrets", () => {
    expect(providerEncryptionKey("")).toBeNull();
    expect(providerEncryptionKey("ab".repeat(32))).toHaveLength(32);
    expect(() => providerEncryptionKey("default-secret")).toThrow();
  });
});
