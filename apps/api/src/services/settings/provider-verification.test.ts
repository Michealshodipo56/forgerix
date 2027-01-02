import jwt from "@fastify/jwt";
import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
const db = vi.hoisted(() => ({ select: vi.fn(), transaction: vi.fn() }));
const listModels = vi.hoisted(() => vi.fn());
vi.mock("../../db", () => ({ db }));
vi.mock("../ai/unified-catalog", () => ({ listModels }));
import { SettingsService } from "./settings-service";
import settingsRoutes, { publicAIProvider } from "../../routes/settings";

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

  it("accepts PostgreSQL raw INSERT timestamps as strings and returns metadata only", async () => {
    const execute = vi.fn().mockResolvedValue([{
      id: "qa-provider", provider_id: "openrouter", provider_name: "QA", base_url: null,
      is_enabled: false, is_default: false, configuration: {}, rate_limits: {},
      created_at: "2027-01-02 01:00:00+00", updated_at: "2027-01-02 01:01:00+00",
    }]);
    db.transaction.mockImplementation((callback: (tx: { execute: typeof execute }) => Promise<unknown>) =>
      callback({ execute }));
    const result = await new SettingsService().createAIProvider("qa-user", {
      providerId: "openrouter", providerName: "QA", apiKey: "synthetic-test-only", isEnabled: false,
    });
    expect(result.createdAt).toBe("2027-01-02T01:00:00.000Z");
    expect(result.updatedAt).toBe("2027-01-02T01:01:00.000Z");
    expect(result.hasKey).toBe(true);
    expect(result).not.toHaveProperty("apiKey");
    expect(db.transaction).toHaveBeenCalledTimes(1);
  });

  it("does not echo query parameters when provider insertion fails", async () => {
    db.transaction.mockRejectedValueOnce(new Error("Database query failed with synthetic-test-key-not-a-credential"));
    const server = Fastify();
    await server.register(jwt, { secret: "synthetic-jwt-test-secret" });
    await server.register(settingsRoutes);
    try {
      const token = server.jwt.sign({ sub: "qa-user" });
      const result = await server.inject({
        method: "POST", url: "/settings/ai-providers", headers: { authorization: `Bearer ${token}` },
        payload: { providerId: "openrouter", providerName: "QA", apiKey: "synthetic-test-key-not-a-credential" },
      });
      expect(result.statusCode).toBe(400);
      expect(result.json()).toEqual({ success: false, error: "Could not save AI provider settings." });
      expect(result.body).not.toContain("synthetic-test-key");
    } finally { await server.close(); }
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
