import type { AIMessage, AIGenerateOptions, AIGenerateResponse, AIProvider } from "./types";
import { PROVIDER_BASE_URLS, type SupportedProvider } from "./provider-config";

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
  readonly name: string;
  private apiKey: string;
  private baseUrl: string;
  private defaultModel: string;

  constructor(apiKey?: string, provider: SupportedProvider = "openrouter") {
    const key = apiKey || process.env.OPENROUTER_API_KEY || process.env.GENERAL_API_KEY;
    if (!key) {
      throw new Error("API key is missing. Please set OPENROUTER_API_KEY or GENERAL_API_KEY in your environment variables.");
    }
    this.apiKey = key;
    this.name = provider;
    this.baseUrl = provider === "openrouter"
      ? process.env.OPENROUTER_BASE_URL || PROVIDER_BASE_URLS.openrouter
      : PROVIDER_BASE_URLS[provider];
    this.defaultModel = {
      evomap: "Gemini 3.1 Pro",
      openrouter: "openrouter/auto",
      openai: "gpt-4o-mini",
      anthropic: "claude-3-5-sonnet-20241022",
      google: "gemini-flash-latest",
      groq: "llama-3.3-70b-versatile",
      deepseek: "deepseek-flash",
      agentrouter: "gpt-5.5",
    }[provider];
  }

  async generate(messages: AIMessage[], options?: AIGenerateOptions): Promise<AIGenerateResponse> {
    const model = options?.model || this.defaultModel;
    const body: OpenRouterRequestBody = {
      model,
      messages,
      temperature: options?.temperature ?? 0.7,
    };

    if (typeof options?.maxTokens === "number" && options.maxTokens > 0) {
      body.max_tokens = options.maxTokens;
    }

    if (options?.responseFormat === "json") {
      body.response_format = { type: "json_object" };
    }

    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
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
          throw new Error(`API Rate Limit Exceeded: ${errorMsg}`);
        }
        if (status === 401) {
          throw new Error(`API Unauthorized / Invalid Key: ${errorMsg}`);
        }
        if (status === 403) {
          throw new Error(`API error (HTTP 403): Access denied for the selected model or account. Choose a model allowed by this API key on Agents / API. Provider response: ${errorMsg}`);
        }
        throw new Error(`API error (HTTP ${status}): ${errorMsg}`);
      }

      const data = (await response.json()) as {
        choices?: Array<{
          message?: {
            content?: string | Array<{ type?: string; text?: string }>;
          };
          text?: string;
        }>;
        output_text?: string;
        usage?: {
          prompt_tokens: number;
          completion_tokens: number;
          total_tokens: number;
        };
      };

      const choice = data.choices?.[0];
      let content = "";
      const rawContent = choice?.message?.content;
      if (typeof rawContent === "string") {
        content = rawContent;
      } else if (Array.isArray(rawContent)) {
        content = rawContent
          .map((part: { text?: string }) =>
            typeof part?.text === "string" ? part.text : "",
          )
          .join("");
      } else if (typeof choice?.text === "string") {
        content = choice.text;
      } else if (typeof data.output_text === "string") {
        content = data.output_text;
      }

      if (!content.trim()) {
        throw new Error(
          "API returned an empty model response. Try another model on the Agents page.",
        );
      }

      const usage = data.usage
        ? {
            promptTokens: data.usage.prompt_tokens,
            completionTokens: data.usage.completion_tokens,
            totalTokens: data.usage.total_tokens,
          }
        : undefined;

      return { content, usage };
    } catch (e: unknown) {
      if (e instanceof Error && (e.message.includes("API Rate") || e.message.includes("API Unauthorized") || e.message.includes("API error"))) {
        throw e;
      }
      const errorMsg = e instanceof Error ? e.message : String(e);
      throw new Error(`Request failed: ${errorMsg}`);
    }
  }

  /**
   * List models available for this API key
   */
  async listModels(): Promise<{ id: string; name: string }[]> {
    try {
      const response = await fetch(`${this.baseUrl}/models`, {
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
        },
      });

      if (!response.ok) {
        return [];
      }

      const data = await response.json() as { data?: { id: string; name?: string }[] };
      return (data.data || []).map((m) => ({
        id: m.id,
        name: m.name || m.id,
      }));
    } catch {
      return [];
    }
  }
}
