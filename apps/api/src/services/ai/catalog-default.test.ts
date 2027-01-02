import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getUnifiedCatalog, orderModelCatalog, resolveModelSelection } from "./unified-catalog";
import { toUserFacingAIError } from "./user-facing-error";

const mocked = vi.hoisted(() => ({ getUserAIProviders: vi.fn(), listServerProviderConfigs: vi.fn() }));
vi.mock("../settings", () => ({ settingsService: mocked }));
vi.mock("./provider-config", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./provider-config")>()),
  listServerProviderConfigs: mocked.listServerProviderConfigs,
}));
beforeEach(() => {
  mocked.getUserAIProviders.mockResolvedValue([]);
  mocked.listServerProviderConfigs.mockReturnValue([{ provider: "evomap", apiKey: "synthetic-key-for-mocked-fetch" }]);
});
afterEach(() => vi.restoreAllMocks());

const preview = { id: "gemini-3.1-pro-preview", name: "Gemini Preview" };
const stable = { id: "evomap-glm-5.1", name: "GLM 5.1" };
const other = { id: "evomap-gpt-5.6-sol", name: "Sol" };

describe("safe platform default selection", () => {
  it("prefers the verified stable server-managed EvoMap model without mutating the provider response", () => {
    const models = [preview, stable, other];
    expect(orderModelCatalog(models, "evomap", "server")).toEqual([stable, preview, other]);
    expect(models).toEqual([preview, stable, other]);
  });
  it("keeps personal catalogs, other vendors, and catalogs without the preferred model unchanged", () => {
    expect(orderModelCatalog([preview, stable], "evomap", "account")).toEqual([preview, stable]);
    expect(orderModelCatalog([preview, stable], "openai", "server")).toEqual([preview, stable]);
    expect(orderModelCatalog([preview, other], "evomap", "server")).toEqual([preview, other]);
  });
  it("selects the platform default only for unspecified model and retains explicit Preview selection", async () => {
    mocked.getUserAIProviders.mockResolvedValue([]);
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ data: [preview, stable, other] })));
    // Each list has a new body stream; synthetic responses are never sent to a provider.
    vi.mocked(globalThis.fetch).mockImplementation(() => Promise.resolve(new Response(JSON.stringify({ data: [preview, stable, other] }))));
    expect((await getUnifiedCatalog("qa-user"))[0].modelId).toBe(stable.id);
    expect((await resolveModelSelection("qa-user")).model).toBe(stable.id);
    expect((await resolveModelSelection("qa-user", `server:evomap:${preview.id}`)).model).toBe(preview.id);
    mocked.getUserAIProviders.mockResolvedValue([{ id: "personal", providerId: "evomap", isEnabled: true, apiKey: "synthetic-personal-key" }]);
    expect((await getUnifiedCatalog("qa-user"))[0].id).toBe(`account:personal:${preview.id}`);
    expect((await resolveModelSelection("qa-user", `account:personal:${preview.id}`)).model).toBe(preview.id);
  });
  it("prefers only genuine advertised DeepSeek text IDs over GLM, never a spoofed display name or vision preview", () => {
    const deepseek = { id: "evomap-deepseek-v4-flash", name: "DeepSeek Flash" };
    const spoof = { id: "unrelated-model", name: "DeepSeek V4 Flash" };
    const vision = { id: "evomap-deepseek-v4-flash-vision-exp", name: "DeepSeek Vision Preview" };
    expect(orderModelCatalog([preview, stable, vision, spoof, deepseek], "evomap", "server")[0]).toBe(deepseek);
    expect(orderModelCatalog([vision, spoof, stable], "evomap", "server")[0]).toBe(stable);
    expect(orderModelCatalog([preview, deepseek], "evomap", "account")[0]).toBe(preview);
    expect(orderModelCatalog([preview, deepseek], "openai", "server")[0]).toBe(preview);
  });

  it("prefers dedicated direct DeepSeek Flash only after its authenticated catalog lists it and isolates credentials", async () => {
    const flash = { id: "deepseek-flash", name: "DeepSeek-V4.1-Flash" };
    const pro = { id: "deepseek-v4-pro", name: "DeepSeek V4 Pro" };
    const vision = { id: "deepseek-v4-flash-vision-exp", name: "Vision Preview" };
    mocked.listServerProviderConfigs.mockReturnValue([
      { provider: "evomap", apiKey: "synthetic-evomap" },
      { provider: "deepseek", apiKey: "synthetic-dedicated" },
    ]);
    const fetchMock = vi.spyOn(globalThis, "fetch").mockImplementation((input, init) => {
      const url = String(input);
      const auth = new Headers(init?.headers).get("Authorization");
      if (url === "https://api.deepseek.com/models") {
        expect(auth).toBe("Bearer synthetic-dedicated");
        return Promise.resolve(new Response(JSON.stringify({ data: [pro, vision, flash] })));
      }
      if (url === "https://api.deepseek.com/chat/completions") {
        expect(auth).toBe("Bearer synthetic-dedicated");
        expect(JSON.parse(String(init?.body))).toMatchObject({ model: flash.id });
        return Promise.resolve(new Response(JSON.stringify({ choices: [{ message: { content: "Synthetic DeepSeek response" } }] })));
      }
      expect(url).toMatch(/evomap.*models$/);
      expect(auth).toBe("Bearer synthetic-evomap");
      return Promise.resolve(new Response(JSON.stringify({ data: [preview, stable, other] })));
    });
    expect((await getUnifiedCatalog("qa-user"))[0].id).toBe("server:deepseek:deepseek-flash");
    const selected = await resolveModelSelection("qa-user");
    expect(selected.provider).toBe("deepseek");
    expect(selected.model).toBe(flash.id);
    expect((await selected.aiProvider.generate([{ role: "user", content: "Synthetic fixture" }], { model: selected.model })).content).toBe("Synthetic DeepSeek response");
    expect((await resolveModelSelection("qa-user", `server:evomap:${stable.id}`)).model).toBe(stable.id);
    expect(fetchMock).toHaveBeenCalled();
  });

  it("keeps stable EvoMap if the optional dedicated DeepSeek key does not verify", async () => {
    mocked.listServerProviderConfigs.mockReturnValue([
      { provider: "evomap", apiKey: "synthetic-evomap" },
      { provider: "deepseek", apiKey: "synthetic-dedicated" },
    ]);
    vi.spyOn(globalThis, "fetch").mockImplementation(input => Promise.resolve(
      String(input).includes("api.deepseek.com")
        ? new Response("", { status: 401 })
        : new Response(JSON.stringify({ data: [preview, stable, other] })),
    ));
    expect((await getUnifiedCatalog("qa-user"))[0].modelId).toBe(stable.id);
    expect((await resolveModelSelection("qa-user")).model).toBe(stable.id);
    await expect(resolveModelSelection("qa-user", "server:deepseek:deepseek-flash")).rejects.toThrow("Selected model is unavailable");
  });

  it("guides the user to select another model after upstream 5xx without exposing arbitrary provider detail", () => {
    const result = toUserFacingAIError(new Error("API error (HTTP 500): provider details with private information"));
    expect(result).toContain("Select another available model");
    expect(result).not.toContain("private information");
  });
});
