import { afterEach, describe, expect, it, vi } from "vitest";

import { inferProviderFromKey } from "../services/ai/provider-config";
import { listModels } from "./models";

afterEach(() => vi.restoreAllMocks());

describe("provider detection", () => {
  it("only infers distinctive key prefixes", () => {
    expect(inferProviderFromKey("gsk_example")).toBe("groq");
    expect(inferProviderFromKey("AIza-example")).toBe("google");
    expect(inferProviderFromKey("sk-or-example")).toBe("openrouter");
    expect(inferProviderFromKey("sk-unknown-example")).toBeNull();
  });

  it("does not treat a public OpenRouter model catalog as key validation", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue({ ok: false, status: 401 } as Response);
    const result = await listModels("sk-or-invalid", "openrouter");
    expect(result.validation).toBe("invalid");
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock.mock.calls[0][0]).toBe("https://openrouter.ai/api/v1/key");
  });

  it("keeps provider outages distinct from invalid credentials", async () => {
    vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("network unavailable"));
    const result = await listModels("gsk_example", "groq");
    expect(result.validation).toBe("unverified");
  });

  it("accepts and lists models from a selected provider", async () => {
    const fetchMock = vi.spyOn(globalThis, "fetch").mockResolvedValue({
      ok: true,
      json: async () => ({ data: [{ id: "deepseek-chat" }] }),
    } as Response);
    const result = await listModels("example", "deepseek");
    expect(result.validation).toBe("valid");
    expect(result.models).toEqual([{ id: "deepseek-chat", name: "deepseek-chat" }]);
    expect(fetchMock.mock.calls[0][0]).toBe("https://api.deepseek.com/models");
  });
});
