import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

import type { RepositoryProvider } from "./repository-export";

export function repositoryCredentialKey(value = process.env.REPOSITORY_TOKEN_ENCRYPTION_KEY): Buffer | null {
  return value && /^[\da-f]{64}$/i.test(value) ? Buffer.from(value, "hex") : null;
}

function scope(userId: string, provider: RepositoryProvider): Buffer {
  return Buffer.from(JSON.stringify(["repository-token", 1, userId, provider]));
}

export function sealRepositoryCredential(key: Buffer, userId: string, provider: RepositoryProvider, token: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(scope(userId, provider));
  const payload = Buffer.concat([cipher.update(token, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), payload.toString("base64url")].join(".");
}

export function openRepositoryCredential(key: Buffer, userId: string, provider: RepositoryProvider, value: string): string {
  const [version, nonce, tag, payload, extra] = value.split(".");
  if (version !== "v1" || !nonce || !tag || !payload || extra !== undefined) {
    throw new Error("Invalid stored repository credential.");
  }
  const iv = Buffer.from(nonce, "base64url");
  const mac = Buffer.from(tag, "base64url");
  if (iv.length !== 12 || mac.length !== 16) throw new Error("Invalid stored repository credential.");
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAAD(scope(userId, provider));
  decipher.setAuthTag(mac);
  return Buffer.concat([decipher.update(Buffer.from(payload, "base64url")), decipher.final()]).toString("utf8");
}
