import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { listServerProviderConfigs } from "./provider-config";

const providerKeys = [
  "OPENAI_API_KEY", "OPENROUTER_API_KEY", "ANTHROPIC_API_KEY", "GOOGLE_API_KEY",
  "GEMINI_API_KEY", "GROQ_API_KEY", "DEEPSEEK_API_KEY", "AGENTROUTER_API_KEY",
  "EVOMAP_API_KEY", "GENERAL_API_KEY", "GENERAL_API_PROVIDER",
];

describe("dedicated DeepSeek platform credential is opt-in and isolated", () => {
  beforeEach(() => providerKeys.forEach(key => vi.stubEnv(key, "")));
  afterEach(() => vi.unstubAllEnvs());

  it("keeps the existing general EvoMap key as sole platform credential absent explicit DeepSeek", () => {
    vi.stubEnv("GENERAL_API_KEY", "sk-evomap-fixture");
    vi.stubEnv("OPENROUTER_API_KEY", "sk-or-fixture");
    expect(listServerProviderConfigs()).toEqual([{ provider: "evomap", apiKey: "sk-evomap-fixture" }]);
  });

  it("allows a distinctly configured DeepSeek key alongside EvoMap without exposing unrelated credentials", () => {
    vi.stubEnv("GENERAL_API_KEY", "sk-evomap-fixture");
    vi.stubEnv("DEEPSEEK_API_KEY", "sk-dedicated-fixture");
    vi.stubEnv("OPENROUTER_API_KEY", "sk-or-fixture");
    expect(listServerProviderConfigs()).toEqual([
      { provider: "evomap", apiKey: "sk-evomap-fixture" },
      { provider: "deepseek", apiKey: "sk-dedicated-fixture" },
    ]);
  });

  it("rejects a recognizable wrong-provider key and same-value reuse", () => {
    vi.stubEnv("GENERAL_API_KEY", "sk-evomap-fixture");
    vi.stubEnv("DEEPSEEK_API_KEY", "sk-evomap-fixture");
    expect(listServerProviderConfigs()).toHaveLength(1);
    vi.stubEnv("DEEPSEEK_API_KEY", "sk-or-different-fixture");
    expect(listServerProviderConfigs()).toHaveLength(1);
  });

  it("does not duplicate an already-direct DeepSeek general provider", () => {
    vi.stubEnv("GENERAL_API_KEY", "sk-direct-fixture");
    vi.stubEnv("GENERAL_API_PROVIDER", "deepseek");
    vi.stubEnv("DEEPSEEK_API_KEY", "sk-other-direct-fixture");
    expect(listServerProviderConfigs()).toEqual([{ provider: "deepseek", apiKey: "sk-direct-fixture" }]);
  });

  it("preserves the existing fail-closed unknown shared-key route", () => {
    vi.stubEnv("GENERAL_API_KEY", "sk-unknown-fixture");
    vi.stubEnv("DEEPSEEK_API_KEY", "sk-direct-fixture");
    expect(listServerProviderConfigs()).toEqual([]);
  });
});
