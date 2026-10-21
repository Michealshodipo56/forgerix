import { describe, expect, it } from "vitest";

import {
  parseProviderModels,
  pickDefaultModel,
  sanitizeApiKey,
} from "./model-catalog";

describe("sanitizeApiKey", () => {
  it("extracts an OpenRouter key from a messy paste", () => {
    expect(
      sanitizeApiKey(
        "sk-evomap-pbp87axou91https://openrouter.ai/keysnby8a23d590cd54e04f248ada605fbe4df7c0",
      ),
    ).toBe("sk-or-v1-nby8a23d590cd54e04f248ada605fbe4df7c0");
  });

  it("prefers an embedded sk-or-v1 key when present", () => {
    expect(
      sanitizeApiKey("prefix sk-or-v1-abc123suffix"),
    ).toBe("sk-or-v1-abc123suffix");
  });
});

describe("parseProviderModels", () => {
  it("parses OpenAI-compatible catalogs", () => {
    expect(
      parseProviderModels("openrouter", {
        data: [
          { id: "deepseek/deepseek-v4-flash", name: "DeepSeek V4 Flash" },
          { id: "anthropic/claude-3.5-sonnet", name: "Claude 3.5 Sonnet" },
        ],
      }),
    ).toEqual([
      { id: "deepseek/deepseek-v4-flash", name: "DeepSeek V4 Flash" },
      { id: "anthropic/claude-3.5-sonnet", name: "Claude 3.5 Sonnet" },
    ]);
  });
});

describe("pickDefaultModel", () => {
  it("prefers DeepSeek V4 Flash when available", () => {
    expect(
      pickDefaultModel([
        { id: "anthropic/claude-3.5-sonnet", name: "Claude" },
        { id: "deepseek/deepseek-v4-flash", name: "DeepSeek V4 Flash" },
      ]),
    ).toBe("deepseek/deepseek-v4-flash");
  });
});
