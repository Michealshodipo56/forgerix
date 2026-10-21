import { resolveSoleModel } from "./sole-model";
import type { AIMessage, AIGenerateOptions, AIGenerateResponse, AIProvider } from "./types";

interface AnthropicResponse {
  content?: Array<{
    text?: string;
  }>;
  usage?: {
    input_tokens: number;
    output_tokens: number;
  };
}

interface AnthropicErrorResponse {
  error?: {
    message?: string;
  };
}

interface AnthropicRequestBody {
  model: string;
  messages: Array<{ role: string; content: string }>;
  max_tokens: number;
  temperature: number;
  system?: string;
}

export class AnthropicProvider implements AIProvider {
  readonly name = "anthropic";
  private apiKey: string;
  private defaultModel = resolveSoleModel();

  constructor(apiKey?: string) {
    const key = apiKey || process.env.ANTHROPIC_API_KEY;
    if (!key) {
      throw new Error("Anthropic API key is missing. Please set ANTHROPIC_API_KEY environment variable.");
    }
    this.apiKey = key;
  }

  async generate(messages: AIMessage[], options?: AIGenerateOptions): Promise<AIGenerateResponse> {
    const model = resolveSoleModel(options?.model);

    // Anthropic separates system prompts from the core messages thread
    const systemMessages = messages.filter((m) => m.role === "system");
    const otherMessages = messages.filter((m) => m.role !== "system");

    const systemPrompt = systemMessages.map((m) => m.content).join("\n\n");

    // Make sure we have a valid max_tokens since Anthropic requires it
    const maxTokens = options?.maxTokens || 4000;

    const body: AnthropicRequestBody = {
      model,
      messages: otherMessages.map((m) => ({
        role: m.role,
        content: m.content,
      })),
      max_tokens: maxTokens,
      temperature: options?.temperature ?? 0.7,
    };

    if (systemPrompt) {
      body.system = systemPrompt;
    }

    try {
      const response = await fetch("https://api.anthropic.com/v1/messages", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": this.apiKey,
          "anthropic-version": "2023-06-01",
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        let errorMsg = response.statusText;
        try {
          const errorData = (await response.json()) as AnthropicErrorResponse;
          if (errorData.error?.message) {
            errorMsg = errorData.error.message;
          }
        } catch {
          // ignore parsing error
        }

        const status = response.status;
        if (status === 429) {
          throw new Error(`Anthropic API Rate Limit Exceeded: ${errorMsg}`);
        }
        if (status === 401) {
          throw new Error(`Anthropic API Unauthorized / Invalid Key: ${errorMsg}`);
        }
        throw new Error(`Anthropic API error (HTTP ${status}): ${errorMsg}`);
      }

      const data = (await response.json()) as AnthropicResponse;
      const content = data.content?.[0]?.text || "";
      const usage = data.usage
        ? {
            promptTokens: data.usage.input_tokens,
            completionTokens: data.usage.output_tokens,
            totalTokens: data.usage.input_tokens + data.usage.output_tokens,
          }
        : undefined;

      return { content, usage };
    } catch (e: unknown) {
      if (e instanceof Error && e.message.includes("Anthropic API")) {
        throw e;
      }
      const errorMsg = e instanceof Error ? e.message : String(e);
      throw new Error(`Anthropic request failed: ${errorMsg}`);
    }
  }
}
