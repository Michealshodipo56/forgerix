import { describe, expect, it, vi } from "vitest";
const db = vi.hoisted(() => ({ select: vi.fn() }));
const listModels = vi.hoisted(() => vi.fn());
vi.mock("../../db", () => ({ db }));
vi.mock("../ai/unified-catalog", () => ({ listModels }));
import { SettingsService } from "./settings-service";
import { publicAIProvider } from "../../routes/settings";

describe("saved AI provider verification", () => {
  it("requires an authenticated actual model list, never fabricates success", async () => {
    db.select.mockReturnValue({ from: () => ({ where: () => ({ limit: () => Promise.resolve([{
      providerId: "openrouter", providerName: "OpenRouter",
      apiKey: Buffer.from("synthetic-provider-key").toString("base64"),
    }]) }) }) });
    const settings = new SettingsService();
    listModels.mockResolvedValueOnce({ validation: "invalid", message: "Rejected", models: [] });
    expect(await settings.testAIProvider("qa-user", "qa-provider")).toEqual({ success: false, error: "Rejected" });
    listModels.mockResolvedValueOnce({ validation: "valid", models: [{ id: "real-provider-model", name: "Example" }] });
    expect(await settings.testAIProvider("qa-user", "qa-provider")).toMatchObject({
      success: true, details: { status: "connected", modelsAvailable: ["real-provider-model"] },
    });
    expect(listModels).toHaveBeenLastCalledWith("synthetic-provider-key", "openrouter");
  });

  it("redacts raw keys from all public provider response metadata", () => {
    const provider = {
      id: "qa", providerId: "openrouter", providerName: "OpenRouter",
      apiKey: "secret", isEnabled: true, isDefault: false,
      configuration: {}, rateLimits: {}, createdAt: "", updatedAt: "",
    };
    const result = publicAIProvider(provider);
    expect(result).not.toHaveProperty("apiKey");
    expect(result.hasKey).toBe(true);
    expect(publicAIProvider({ ...provider, apiKey: undefined, hasKey: true }).hasKey).toBe(true);
  });
});
