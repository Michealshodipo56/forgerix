import { afterEach, describe, expect, it, vi } from "vitest";
import { getUnifiedCatalog, orderModelCatalog, resolveModelSelection } from "./unified-catalog";
import { toUserFacingAIError } from "./user-facing-error";

const mocked = vi.hoisted(() => ({ getUserAIProviders: vi.fn() }));
vi.mock("../settings", () => ({ settingsService: mocked }));
vi.mock("./provider-config", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./provider-config")>()),
  listServerProviderConfigs: () => [{ provider: "evomap", apiKey: "synthetic-key-for-mocked-fetch" }],
}));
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
  it("guides the user to select another model after upstream 5xx without exposing arbitrary provider detail", () => {
    const result = toUserFacingAIError(new Error("API error (HTTP 500): provider details with private information"));
    expect(result).toContain("Select another available model");
    expect(result).not.toContain("private information");
  });
});
