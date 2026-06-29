import type { AIMessage, AIGenerateOptions, AIGenerateResponse, AIProvider } from "./types";

interface OpenRouterResponse {
  choices?: Array<{
    message?: {
      content?: string;
    };
  }>;
  usage?: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

interface OpenRouterErrorResponse {
  error?: {
    message?: string;
  };
}

interface OpenRouterRequestBody {
  model: string;
  messages: AIMessage[];
  temperature: number;
  max_tokens?: number;
  response_format?: { type: "json_object" };
}

export class OpenRouterProvider implements AIProvider {
  readonly name = "openrouter";
  private apiKey: string;
  private defaultModel = "meta-llama/llama-3-70b-instruct";

  constructor(apiKey?: string) {
    const key = apiKey || process.env.OPENROUTER_API_KEY;
    if (!key) {
      throw new Error("OpenRouter API key is missing. Please set OPENROUTER_API_KEY environment variable.");
    }
    this.apiKey = key;
  }

  async generate(messages: AIMessage[], options?: AIGenerateOptions): Promise<AIGenerateResponse> {
    const model = options?.model || this.defaultModel;
    const body: OpenRouterRequestBody = {
      model,
      messages,
      temperature: options?.temperature ?? 0.7,
      max_tokens: options?.maxTokens,
    };

    if (options?.responseFormat === "json") {
      body.response_format = { type: "json_object" };
    }

    try {
      const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${this.apiKey}`,
          "HTTP-Referer": process.env.WEB_URL || "http://localhost:3000",
          "X-Title": "PromptForge",
        },
        body: JSON.stringify(body),
      });

      if (!response.ok) {
        let errorMsg = response.statusText;
        try {
          const errorData = (await response.json()) as OpenRouterErrorResponse;
          if (errorData.error?.message) {
            errorMsg = errorData.error.message;
          }
        } catch {
          // ignore parsing error
        }

        const status = response.status;
        if (status === 429) {
          throw new Error(`OpenRouter API Rate Limit Exceeded: ${errorMsg}`);
        }
        if (status === 401) {
          throw new Error(`OpenRouter API Unauthorized / Invalid Key: ${errorMsg}`);
        }
        throw new Error(`OpenRouter API error (HTTP ${status}): ${errorMsg}`);
      }

      const data = (await response.json()) as OpenRouterResponse;
      const content = data.choices?.[0]?.message?.content || "";
      const usage = data.usage
        ? {
            promptTokens: data.usage.prompt_tokens,
            completionTokens: data.usage.completion_tokens,
            totalTokens: data.usage.total_tokens,
          }
        : undefined;

      return { content, usage };
    } catch (e: unknown) {
      if (e instanceof Error && e.message.includes("OpenRouter API")) {
        throw e;
      }
      const errorMsg = e instanceof Error ? e.message : String(e);
      throw new Error(`OpenRouter request failed: ${errorMsg}`);
    }
  }
}
