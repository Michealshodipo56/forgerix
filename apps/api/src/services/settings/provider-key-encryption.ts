import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

/**
 * Encrypt new provider credentials when the shared host secret is configured.
 * Legacy base64 data stays readable while operators coordinate a cross-host
 * migration. An encrypted row never falls back to legacy decoding.
 */
export function providerEncryptionKey(value = process.env.SETTINGS_ENCRYPTION_KEY): Buffer | null {
  if (!value) return null;
  if (!/^[\da-f]{64}$/i.test(value)) throw new Error("Invalid SETTINGS_ENCRYPTION_KEY configuration.");
  return Buffer.from(value, "hex");
}

/**
 * Until every failover host can read v1 credentials, writes remain legacy.
 * Never downgrade an already-encrypted record when a host flag is missing.
 */
export function providerWriteKey(stored?: string | null): Buffer | null {
  if (process.env.SETTINGS_ENCRYPTION_WRITE_V1 !== "true" && !stored?.startsWith("v1.")) return null;
  const key = providerEncryptionKey();
  if (!key) throw new Error("Provider credential encryption is not configured.");
  return key;
}

export function openConfiguredProviderKey(userId: string, providerId: string, stored: string): string {
  return openProviderKey(stored.startsWith("v1.") ? providerEncryptionKey() : null, userId, providerId, stored);
}

function scope(userId: string, providerId: string): Buffer {
  return Buffer.from(JSON.stringify(["provider-key", 1, userId, providerId]), "utf8");
}

export function sealProviderKey(key: Buffer | null, userId: string, providerId: string, secret: string): string {
  if (!key) return Buffer.from(secret, "utf8").toString("base64");
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", key, iv);
  cipher.setAAD(scope(userId, providerId));
  const ciphertext = Buffer.concat([cipher.update(secret, "utf8"), cipher.final()]);
  return ["v1", iv.toString("base64url"), cipher.getAuthTag().toString("base64url"), ciphertext.toString("base64url")].join(".");
}

export function openProviderKey(key: Buffer | null, userId: string, providerId: string, stored: string): string {
  if (!stored.startsWith("v1.")) {
    return Buffer.from(stored, "base64").toString("utf8");
  }
  if (!key) throw new Error("Provider credential encryption is not configured.");
  const [version, nonce, tag, ciphertext, extra] = stored.split(".");
  if (version !== "v1" || !nonce || !tag || !ciphertext || extra !== undefined) {
    throw new Error("Invalid stored provider credential.");
  }
  const iv = Buffer.from(nonce, "base64url");
  const mac = Buffer.from(tag, "base64url");
  if (iv.length !== 12 || mac.length !== 16) throw new Error("Invalid stored provider credential.");
  const decipher = createDecipheriv("aes-256-gcm", key, iv);
  decipher.setAAD(scope(userId, providerId));
  decipher.setAuthTag(mac);
  return Buffer.concat([decipher.update(Buffer.from(ciphertext, "base64url")), decipher.final()]).toString("utf8");
}
