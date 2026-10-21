import { settingsApi, type AIProviderConfig } from "@/lib/api/settings";

const LOCAL_KEYS_STORAGE_KEY = "promptforge_api_keys";

type LegacyStoredKey = {
  provider?: string;
  key?: string;
  providerHint?: string;
  detectedProvider?: string;
};

function clearLocalApiKeys(): void {
  try {
    localStorage.removeItem(LOCAL_KEYS_STORAGE_KEY);
  } catch {
    /* storage may be unavailable */
  }
}

function readLegacyLocalKeys(): LegacyStoredKey[] {
  try {
    const raw = localStorage.getItem(LOCAL_KEYS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as LegacyStoredKey[]) : [];
  } catch {
    return [];
  }
}

export function pickAccountProvider(
  providers: AIProviderConfig[],
): AIProviderConfig | null {
  const enabled = providers.filter((item) => item.isEnabled && item.apiKey);
  return (
    enabled.find((item) => item.configuration?.source === "general") ||
    enabled.find((item) => item.isDefault) ||
    enabled[0] ||
    null
  );
}

function matchingAccountRows(
  providers: AIProviderConfig[],
  providerId: string,
): AIProviderConfig[] {
  const general = providers.filter(
    (item) => item.configuration?.source === "general",
  );
  if (general.length > 0) return general;
  const sameProvider = providers.filter((item) => item.providerId === providerId);
  if (sameProvider.length > 0) return sameProvider;
  return providers.filter((item) => item.isDefault);
}

export async function upsertAccountApiKey(options: {
  apiKey: string;
  providerId: string;
  providerName?: string;
}): Promise<void> {
  const { data: existing } = await settingsApi.getAIProviders();
  const matches = matchingAccountRows(existing, options.providerId);
  const configuration = {
    source: "general",
    detectedProvider: options.providerId,
  };

  if (matches.length > 0) {
    const sameProvider = matches.filter(
      (match) => match.providerId === options.providerId,
    );
    const otherProvider = matches.filter(
      (match) => match.providerId !== options.providerId,
    );
    for (const match of otherProvider) {
      await settingsApi.deleteAIProvider(match.id);
    }
    if (sameProvider.length > 0) {
      for (const match of sameProvider) {
        await settingsApi.updateAIProvider(match.id, {
          apiKey: options.apiKey,
          isEnabled: true,
          isDefault: true,
          providerName: options.providerName || match.providerName,
          configuration: {
            ...match.configuration,
            ...configuration,
          },
        });
      }
      return;
    }
  }

  await settingsApi.createAIProvider({
    providerId: options.providerId,
    providerName: options.providerName || options.providerId,
    apiKey: options.apiKey,
    isEnabled: true,
    isDefault: true,
    configuration,
  });
}

export async function deleteAccountApiKeys(): Promise<void> {
  const { data: existing } = await settingsApi.getAIProviders();
  const general = existing.filter(
    (item) => item.configuration?.source === "general",
  );
  const targets =
    general.length > 0
      ? general
      : existing.filter((item) => item.isDefault && item.apiKey);
  for (const match of targets) {
    await settingsApi.deleteAIProvider(match.id);
  }
}

async function runLegacyKeyMigration(): Promise<AIProviderConfig[]> {
  const { data } = await settingsApi.getAIProviders();
  const legacy = readLegacyLocalKeys();
  const selected =
    legacy.find((item) => item.provider === "general" && item.key?.trim()) ||
    legacy.find((item) => item.key?.trim());
  const localKey = selected?.key?.trim();

  if (pickAccountProvider(data)?.apiKey) {
    clearLocalApiKeys();
    return data;
  }
  if (!localKey) {
    clearLocalApiKeys();
    return data;
  }

  const inferred =
    selected?.provider === "general"
      ? selected.providerHint || selected.detectedProvider
      : selected?.provider;
  const providerId =
    inferred && inferred !== "unknown" ? inferred : "evomap";

  await upsertAccountApiKey({
    apiKey: localKey,
    providerId,
  });
  clearLocalApiKeys();
  const { data: refreshed } = await settingsApi.getAIProviders();
  return refreshed;
}

let migrateInFlight: Promise<AIProviderConfig[]> | null = null;

/**
 * One-time move of a browser-only key onto the signed-in account, then wipe
 * the local copy. Concurrent callers share one request. If the account write
 * fails, the local key is left in place so this can retry on the next load.
 */
export function migrateLegacyLocalKeyToAccount(): Promise<AIProviderConfig[]> {
  if (typeof window === "undefined") {
    return Promise.resolve([]);
  }
  if (!migrateInFlight) {
    migrateInFlight = runLegacyKeyMigration().finally(() => {
      migrateInFlight = null;
    });
  }
  return migrateInFlight;
}
