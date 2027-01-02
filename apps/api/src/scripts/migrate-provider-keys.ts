/**
 * Operator-only migration. Run dry-run first; configure the same secret on
 * every API host and retain a backup before applying. Never prints keys.
 */
import "../load-env";
import postgres from "postgres";
import { openProviderKey, providerEncryptionKey, sealProviderKey } from "../services/settings/provider-key-encryption";

async function main() {
  const key = providerEncryptionKey();
  if (!key || !process.env.DATABASE_URL) throw new Error("Configure DATABASE_URL and SETTINGS_ENCRYPTION_KEY.");
  const apply = process.argv.includes("--apply");
  if (apply && process.env.SETTINGS_ENCRYPTION_WRITE_V1 !== "true") throw new Error("Encryption writes must be explicitly enabled after coordinating all hosts.");
  const sql = postgres(process.env.DATABASE_URL, { max: 1 });
  try {
    await sql.begin(async tx => {
      // Short advisory lock coordinates this operator script, not app writes.
      await tx`select pg_advisory_xact_lock(hashtext('forgerix-provider-key-migration-v1'))`;
      const rows = await tx<{ id: string; user_id: string; provider_id: string; api_key: string }[]>
        `select id, user_id, provider_id, api_key from user_ai_providers where api_key is not null and api_key <> ''`;
      let legacy = 0;
      for (const row of rows) {
        const plaintext = openProviderKey(key, row.user_id, row.provider_id, row.api_key);
        if (!plaintext) throw new Error("Invalid empty credential; inspect the affected row without displaying the key.");
        if (row.api_key.startsWith("v1.")) continue;
        legacy++;
        if (!apply) continue;
        const ciphertext = sealProviderKey(key, row.user_id, row.provider_id, plaintext);
        if (openProviderKey(key, row.user_id, row.provider_id, ciphertext) !== plaintext) throw new Error("Credential validation failed.");
        const updated = await tx`update user_ai_providers set api_key = ${ciphertext}, updated_at = now()
          where id = ${row.id} and api_key = ${row.api_key} returning id`;
        if (updated.length !== 1) throw new Error("A credential changed concurrently; retry in a maintenance window.");
      }
      console.log(JSON.stringify({ mode: apply ? "apply" : "dry-run", rows: rows.length, legacyRows: legacy, alreadyEncrypted: rows.length - legacy }));
    });
  } finally {
    await sql.end();
  }
}

void main().catch(() => {
  // Database driver errors can contain query parameters. Do not print reasons
  // that may include a credential.
  console.error("Provider-key migration failed; no partial migration was committed.");
  process.exitCode = 1;
});
