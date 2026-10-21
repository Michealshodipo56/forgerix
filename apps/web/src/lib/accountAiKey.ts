import { settingsApi, type AIProviderConfig } from "@/lib/api/settings";

const LOCAL_KEYS_STORAGE_KEY = "promptforge_api_keys";

export const KEY_SLOTS = ["evomap", "anthropic", "google", "general"] as const;
export type KeySlot = (typeof KEY_SLOTS)[number];

const DEDICATED_SLOTS: KeySlot[] = ["evomap", "anthropic", "google"];

type LegacyStoredKey = {
  provider?: string;
  key?: string;
  providerHint?: string;
  detectedProvider?: string;
};

function isKeySlot(value: string | undefined): value is KeySlot {
  return KEY_SLOTS.includes(value as KeySlot);
}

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
    enabled.find((item) => item.isDefault) ||
    enabled.find((item) => item.configuration?.source === "general") ||
    enabled[0] ||
    null
  );
}

export function matchAccountProviderForSlot(
  providers: AIProviderConfig[],
  slot: KeySlot,
): AIProviderConfig | null {
  const enabled = providers.filter((item) => item.isEnabled && item.apiKey);
  const bySource = enabled.find((item) => item.configuration?.source === slot);
  if (bySource) return bySource;

  if (slot === "general") {
    return (
      enabled.find((item) => item.configuration?.source === "general") ||
      enabled.find((item) => !DEDICATED_SLOTS.includes(item.providerId as KeySlot)) ||
      null
    );
  }

  return (
    enabled.find(
      (item) =>
        item.providerId === slot &&
        item.configuration?.source !== "general",
    ) || null
  );
}

function matchingAccountRows(
  providers: AIProviderConfig[],
  source: KeySlot,
  providerId: string,
): AIProviderConfig[] {
  const bySource = providers.filter(
    (item) => item.configuration?.source === source,
  );
  if (bySource.length > 0) return bySource;

  return providers.filter((item) => item.providerId === providerId);
}

export async function upsertAccountApiKey(options: {
  apiKey: string;
  providerId: string;
  source: KeySlot;
  providerName?: string;
}): Promise<void> {
  const { data: existing } = await settingsApi.getAIProviders();
  const matches = matchingAccountRows(
    existing,
    options.source,
    options.providerId,
  );
  const configuration = {
    source: options.source,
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

export async function deleteAccountApiKey(source: KeySlot): Promise<void> {
  const { data: existing } = await settingsApi.getAIProviders();
  const targets = existing.filter(
    (item) =>
      item.configuration?.source === source ||
      (source !== "general" &&
        item.providerId === source &&
        item.configuration?.source !== "general"),
  );
  for (const match of targets) {
    await settingsApi.deleteAIProvider(match.id);
  }

  const remaining = (await settingsApi.getAIProviders()).data.filter(
    (item) => item.isEnabled && item.apiKey,
  );
  if (remaining.length > 0 && !remaining.some((item) => item.isDefault)) {
    await settingsApi.updateAIProvider(remaining[0].id, { isDefault: true });
  }
}

async function runLegacyKeyMigration(): Promise<AIProviderConfig[]> {
  const { data } = await settingsApi.getAIProviders();
  const legacy = readLegacyLocalKeys();
  let changed = false;

  for (const item of legacy) {
    const localKey = item.key?.trim();
    if (!localKey) continue;

    const slot: KeySlot = isKeySlot(item.provider) ? item.provider : "general";
    if (matchAccountProviderForSlot(data, slot)?.apiKey) continue;

    const inferred =
      slot === "general"
        ? item.providerHint || item.detectedProvider
        : slot;
    const providerId =
      inferred && inferred !== "unknown" ? inferred : slot === "general" ? "openrouter" : slot;

    await upsertAccountApiKey({
      apiKey: localKey,
      providerId,
      source: DEDICATED_SLOTS.includes(providerId as KeySlot)
        ? (providerId as KeySlot)
        : slot,
    });
    changed = true;
  }

  clearLocalApiKeys();
  if (!changed) return data;
  const { data: refreshed } = await settingsApi.getAIProviders();
  return refreshed;
}

let migrateInFlight: Promise<AIProviderConfig[]> | null = null;

/**
 * One-time move of browser-only keys onto the signed-in account, then wipe
 * the local copy. Concurrent callers share one request.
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
