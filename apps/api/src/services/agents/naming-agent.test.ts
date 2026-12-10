import { describe, expect, it, vi } from "vitest";

import { NamingAgent, UnusableNamingOutputError } from "./naming-agent";
import type { AIProvider } from "../ai/types";

const input = {
  idea: "Volunteer-run neighborhood book lending service",
  candidateCount: 8,
};
const usable = {
  content: JSON.stringify({
    candidates: [
      { name: "Pagekin", style: "Invented", rationale: "A neighborhood of readers.", domains: ["unrelated.com"] },
      { name: "Folio", style: "Real words", rationale: "A place to browse and borrow." },
      { name: "Lendleaf", style: "Compound", rationale: "Books passed from neighbor to neighbor." },
      { name: "pagekin", style: "Invented", rationale: "Duplicate." },
    ],
  }),
};

function provider() {
  const generate = vi.fn<AIProvider["generate"]>();
  return { generate, name: "test" };
}

describe("NamingAgent", () => {
  it("generates brand domains itself and deduplicates model candidates", async () => {
    const ai = provider();
    ai.generate.mockResolvedValueOnce(usable);
    const result = await new NamingAgent().execute(ai, input, "selected");
    expect(result.candidates.map((item) => item.name)).toEqual(["Pagekin", "Folio", "Lendleaf"]);
    expect(result.candidates[0]?.domains).toEqual(["pagekin.com", "pagekin.co", "pagekin.io", "pagekin.app"]);
    expect(ai.generate).toHaveBeenCalledTimes(1);
  });

  it("recovers from empty provider output with a shorter text-mode retry on the same model", async () => {
    const ai = provider();
    ai.generate
      .mockRejectedValueOnce(new Error("API returned an empty model response (finish reason: length)."))
      .mockResolvedValueOnce(usable);
    await expect(new NamingAgent().execute(ai, input, "selected")).resolves.toMatchObject({
      candidates: [{ name: "Pagekin" }, { name: "Folio" }, { name: "Lendleaf" }],
    });
    expect(ai.generate).toHaveBeenNthCalledWith(
      1, expect.any(Array), expect.objectContaining({ model: "selected", responseFormat: "json" }),
    );
    const compactPrompt: unknown = expect.stringContaining("up to 6 distinct names");
    expect(ai.generate).toHaveBeenNthCalledWith(
      2,
      [
        expect.objectContaining({ role: "system" }),
        expect.objectContaining({ role: "user", content: compactPrompt }),
      ],
      expect.objectContaining({ model: "selected", responseFormat: "text" }),
    );
  });

  it("does not retry rejected keys", async () => {
    const ai = provider();
    const denied = new Error("API Unauthorized / Invalid Key");
    ai.generate.mockRejectedValue(denied);
    await expect(new NamingAgent().execute(ai, input)).rejects.toBe(denied);
    expect(ai.generate).toHaveBeenCalledTimes(1);
  });

  it("returns a naming-specific error after two invalid responses", async () => {
    const ai = provider();
    ai.generate.mockResolvedValue({ content: "no valid JSON" });
    await expect(new NamingAgent().execute(ai, input)).rejects.toBeInstanceOf(UnusableNamingOutputError);
    expect(ai.generate).toHaveBeenCalledTimes(2);
  });
});
