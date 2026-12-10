import { describe, expect, it } from "vitest";

import { openRepositoryCredential, repositoryCredentialKey, sealRepositoryCredential } from "./repository-credentials";

describe("saved repository tokens", () => {
  const key = Buffer.alloc(32, 78);
  const token = "synthetic-example-only";

  it("requires a dedicated 256-bit key instead of falling back to plaintext", () => {
    expect(repositoryCredentialKey("")).toBeNull();
    expect(repositoryCredentialKey("improper-secret")).toBeNull();
    expect(repositoryCredentialKey("01".repeat(32))).toEqual(Buffer.alloc(32, 1));
  });

  it("uses a fresh nonce, encrypts the token, and reads it only in its original scope", () => {
    const sealed = sealRepositoryCredential(key, "account-a", "github", token);
    expect(sealed).not.toContain(token);
    expect(sealed).not.toEqual(sealRepositoryCredential(key, "account-a", "github", token));
    expect(openRepositoryCredential(key, "account-a", "github", sealed)).toBe(token);
    expect(() => openRepositoryCredential(key, "account-b", "github", sealed)).toThrow();
    expect(() => openRepositoryCredential(key, "account-a", "gitlab", sealed)).toThrow();
    expect(() => openRepositoryCredential(Buffer.alloc(32, 4), "account-a", "github", sealed)).toThrow();
  });
});
