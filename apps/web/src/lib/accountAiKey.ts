import { settingsApi, type AIProviderConfig } from "@/lib/api/settings";

export const KEY_SLOTS = ["anthropic", "google", "general"] as const;
export type KeySlot = (typeof KEY_SLOTS)[number];

const DEDICATED_SLOTS: KeySlot[] = ["anthropic", "google"];

export function pickAccountProvider(
  providers: AIProviderConfig[],
): AIProviderConfig | null {
  const enabled = providers.filter((item) => item.isEnabled && (item.hasKey ?? Boolean(item.apiKey)));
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
  const enabled = providers.filter((item) => item.isEnabled && (item.hasKey ?? Boolean(item.apiKey)));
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
    (item) => item.isEnabled && (item.hasKey ?? Boolean(item.apiKey)),
  );
  if (remaining.length > 0 && !remaining.some((item) => item.isDefault)) {
    await settingsApi.updateAIProvider(remaining[0].id, { isDefault: true });
  }
}

/** Do not migrate browser-wide legacy keys into an unverified account.
 * Those credentials lack account ownership and must be entered again by their owner.
 */
async function runLegacyKeyMigration(): Promise<AIProviderConfig[]> {
  const { data } = await settingsApi.getAIProviders();
  return data;
}

/** Load credentials from the authenticated account; never use device-wide keys. */
export function migrateLegacyLocalKeyToAccount(): Promise<AIProviderConfig[]> {
  return typeof window === "undefined" ? Promise.resolve([]) : runLegacyKeyMigration();
}
