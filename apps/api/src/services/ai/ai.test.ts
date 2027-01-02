/* eslint-disable @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-argument, @typescript-eslint/require-await */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { AnthropicProvider } from "./anthropic";
import { getAIProvider } from "./factory";
import { OpenAIProvider } from "./openai";
import { OpenRouterProvider } from "./openrouter";

describe("AI Provider Layer Abstraction", () => {
  let fetchMock: any;

  beforeEach(() => {
    fetchMock = vi.spyOn(globalThis, "fetch");
    process.env.OPENAI_API_KEY = "test-openai-key";
    process.env.ANTHROPIC_API_KEY = "test-anthropic-key";
    process.env.OPENROUTER_API_KEY = "test-openrouter-key";
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("API Provider Factory", () => {
    it("should instantiate OpenAI provider", () => {
      const p = getAIProvider("openai");
      expect(p).toBeInstanceOf(OpenAIProvider);
      expect(p.name).toBe("openai");
    });

    it("should instantiate Anthropic provider", () => {
      const p = getAIProvider("Anthropic");
      expect(p).toBeInstanceOf(AnthropicProvider);
      expect(p.name).toBe("anthropic");
    });

    it("should instantiate OpenRouter provider", () => {
      const p = getAIProvider("openrouter");
      expect(p).toBeInstanceOf(OpenRouterProvider);
      expect(p.name).toBe("openrouter");
    });

    it("routes a selected Groq key to Groq rather than OpenRouter", async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => ({ choices: [{ message: { content: "ok" } }] }),
      });
      const provider = getAIProvider("groq", "gsk_user-key");
      await provider.generate([{ role: "user", content: "hello" }]);
      expect(fetchMock).toHaveBeenCalledWith(
        "https://api.groq.com/openai/v1/chat/completions",
        expect.objectContaining({
          headers: expect.objectContaining({ Authorization: "Bearer gsk_user-key" }),
        }),
      );
    });

    it("explains when a key cannot use the selected model", async () => {
      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 403,
        statusText: "Forbidden",
        json: async () => ({ error: { message: "Token is not allowed to use this model" } }),
      });
      const provider = getAIProvider("openrouter", "sk-or-example");
      await expect(provider.generate([{ role: "user", content: "hello" }], { model: "restricted-model" }))
        .rejects.toThrow(/Choose a model allowed by this API key/);
    });

    it("should allow api key override", () => {
      const p = getAIProvider("openai", "custom-key");
      expect(p).toBeInstanceOf(OpenAIProvider);
    });

    it("should throw on unsupported provider", () => {
      expect(() => getAIProvider("gemini")).toThrow("Unsupported AI provider");
    });
  });

  describe("DeepSeek Flash completion controls", () => {
    it.each([
      ["evomap", "evomap-deepseek-flash"],
      ["evomap", "evomap-deepseek-v4-flash"],
      ["deepseek", "deepseek-flash"],
    ])("uses the non-thinking mode for %s / %s", async (providerName, model) => {
      fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ choices: [{ finish_reason: "stop", message: { content: '{"ok":true}' } }] }) });
      const provider = getAIProvider(providerName, "test-key");
      const result = await provider.generate([{ role: "user", content: "Return JSON" }], { model, maxTokens: 400, responseFormat: "json" });
      const body = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(body.thinking).toEqual({ type: "disabled" });
      expect(body.reasoning_effort).toBe("none");
      expect(body.model).toBe(model);
      expect(body.max_tokens).toBe(400);
      expect(body.response_format).toEqual({ type: "json_object" });
      expect(result.content).toBe('{"ok":true}');
    });

    it.each([["evomap", "evomap-glm-5.1"], ["openrouter", "deepseek/deepseek-flash"]])("does not add provider-specific control for %s / %s", async (providerName, model) => {
      fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ choices: [{ finish_reason: "stop", message: { content: "ok" } }] }) });
      await getAIProvider(providerName, "test-key").generate([{ role: "user", content: "hello" }], { model });
      expect(JSON.parse(fetchMock.mock.calls[0][1].body)).not.toHaveProperty("thinking");
      expect(JSON.parse(fetchMock.mock.calls[0][1].body)).not.toHaveProperty("reasoning_effort");
    });

    it("rejects an empty completion when its budget is exhausted", async () => {
      fetchMock.mockResolvedValueOnce({ ok: true, json: async () => ({ choices: [{ finish_reason: "length", message: { content: "" } }], usage: { completion_tokens: 400 } }) });
      await expect(getAIProvider("evomap", "test-key").generate([{ role: "user", content: "hello" }], { model: "evomap-deepseek-flash", maxTokens: 400 })).rejects.toThrow(/finish reason: length/);
    });
  });

  describe("OpenAI Provider", () => {
    it("should correctly compile parameters and success mapping", async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => {
          await Promise.resolve();
          return {
            choices: [
              {
                message: {
                  content: "mocked openai response",
                },
              },
            ],
            usage: {
              prompt_tokens: 10,
              completion_tokens: 15,
              total_tokens: 25,
            },
          };
        },
      });

      const provider = new OpenAIProvider();
      const res = await provider.generate(
        [
          { role: "system", content: "sys prompt" },
          { role: "user", content: "hello" },
        ],
        { temperature: 0.5, maxTokens: 100 }
      );

      expect(res.content).toBe("mocked openai response");
      expect(res.usage).toEqual({
        promptTokens: 10,
        completionTokens: 15,
        totalTokens: 25,
      });

      expect(fetchMock).toHaveBeenCalledWith(
        "https://api.openai.com/v1/chat/completions",
        expect.objectContaining({
          method: "POST",
          headers: expect.objectContaining({
            Authorization: "Bearer test-openai-key",
          }),
        })
      );

      const sentBody = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(sentBody.temperature).toBe(0.5);
      expect(sentBody.max_tokens).toBe(100);
      expect(sentBody.messages).toHaveLength(2);
    });

    it("should throw rate limit error on 429 status code", async () => {
      fetchMock.mockResolvedValueOnce({
        ok: false,
        status: 429,
        statusText: "Too Many Requests",
        json: async () => {
          await Promise.resolve();
          return { error: { message: "Rate limit reached" } };
        },
      });

      const provider = new OpenAIProvider();
      await expect(provider.generate([{ role: "user", content: "hello" }])).rejects.toThrow(
        "Rate Limit Exceeded"
      );
    });
  });

  describe("Anthropic Provider", () => {
    it("should extract system prompt to top level and parse response content", async () => {
      fetchMock.mockResolvedValueOnce({
        ok: true,
        json: async () => {
          await Promise.resolve();
          return {
            content: [
              {
                text: "mocked anthropic response",
              },
            ],
            usage: {
              input_tokens: 20,
              output_tokens: 30,
            },
          };
        },
      });

      const provider = new AnthropicProvider();
      const res = await provider.generate([
        { role: "system", content: "sys prompt" },
        { role: "user", content: "hello" },
      ]);

      expect(res.content).toBe("mocked anthropic response");
      expect(res.usage).toEqual({
        promptTokens: 20,
        completionTokens: 30,
        totalTokens: 50,
      });

      expect(fetchMock).toHaveBeenCalledWith(
        "https://api.anthropic.com/v1/messages",
        expect.objectContaining({
          headers: expect.objectContaining({
            "x-api-key": "test-anthropic-key",
            "anthropic-version": "2023-06-01",
          }),
        })
      );

      const sentBody = JSON.parse(fetchMock.mock.calls[0][1].body);
      expect(sentBody.system).toBe("sys prompt");
      expect(sentBody.messages).toHaveLength(1);
      expect(sentBody.messages[0]).toEqual({ role: "user", content: "hello" });
    });
  });
});
