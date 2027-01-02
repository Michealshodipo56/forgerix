import type { AIMessage, AIGenerateOptions, AIGenerateResponse, AIProvider } from "./types";
import { PROVIDER_BASE_URLS, type SupportedProvider } from "./provider-config";
import { resolveSoleModel } from "./sole-model";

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
  thinking?: { type: "disabled" };
  reasoning_effort?: "none";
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
    this.defaultModel = resolveSoleModel();
  }

  async generate(messages: AIMessage[], options?: AIGenerateOptions): Promise<AIGenerateResponse> {
    const model = resolveSoleModel(options?.model);
    const body: OpenRouterRequestBody = {
      model,
      messages,
      temperature: options?.temperature ?? 0.7,
    };

    // DeepSeek Flash defaults to thinking mode. Reasoning counts against the
    // completion budget and can exhaust it before any document text is emitted.
    // Only send the verified control to the exact supported model/provider IDs;
    // leave other providers and model selections unchanged.
    if ((this.name === "evomap" && ["evomap-deepseek-flash", "evomap-deepseek-v4-flash"].includes(model)) ||
        (this.name === "deepseek" && ["deepseek-flash", "deepseek-v4-flash"].includes(model))) {
      body.thinking = { type: "disabled" };
      // Some compatible gateways forward reasoning_effort instead of thinking.
      body.reasoning_effort = "none";
    }

    if (typeof options?.maxTokens === "number" && options.maxTokens > 0) {
      body.max_tokens = options.maxTokens;
    }

    if (options?.responseFormat === "json") {
      body.response_format = { type: "json_object" };
    }

    const started = Date.now();
    try {
      const response = await fetch(`${this.baseUrl}/chat/completions`, {
        signal: AbortSignal.timeout(120000),
        redirect: "error",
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
        error?: { message?: string; code?: string | number };
        choices?: Array<{
          finish_reason?: string;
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
          completion_tokens_details?: { reasoning_tokens?: number };
        };
      };

      if (data.error) throw new Error("API error: " + (data.error.message || "Provider returned an error payload"));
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
      }
      if (!content.trim() && typeof choice?.text === "string") {
        content = choice.text;
      }
      if (!content.trim() && typeof data.output_text === "string") {
        content = data.output_text;
      }

      if (!content.trim()) {
        const reason = String(choice?.finish_reason ?? "unknown").replace(/[^a-zA-Z0-9_-]/g, "").slice(0, 40);
        console.warn(`[ai] provider=${this.name} outcome=empty finish=${reason} maxTokens=${body.max_tokens ?? "default"} completionTokens=${data.usage?.completion_tokens ?? "unknown"} elapsedMs=${Date.now() - started}`);
        throw new Error("API returned an empty model response (finish reason: " + reason + ").");
      }
      if (choice?.finish_reason === "length") {
        console.warn(`[ai] provider=${this.name} outcome=truncated maxTokens=${body.max_tokens ?? "default"} completionTokens=${data.usage?.completion_tokens ?? "unknown"} elapsedMs=${Date.now() - started}`);
        throw new Error("AI output was truncated before the document was complete.");
      }

      const usage = data.usage
        ? {
            promptTokens: data.usage.prompt_tokens,
            completionTokens: data.usage.completion_tokens,
            totalTokens: data.usage.total_tokens,
          }
        : undefined;

      if (body.thinking?.type === "disabled") {
        const reasoning = data.usage?.completion_tokens_details?.reasoning_tokens;
        console.info(`[ai] provider=${this.name} outcome=complete maxTokens=${body.max_tokens ?? "default"} completionTokens=${data.usage?.completion_tokens ?? "unknown"} reasoningTokens=${typeof reasoning === "number" ? reasoning : "unknown"} elapsedMs=${Date.now() - started}`);
      }
      return { content, usage };
    } catch (e: unknown) {
      if (e instanceof Error && (e.message.includes("API Rate") || e.message.includes("API Unauthorized") || e.message.includes("API error"))) {
        throw e;
      }
      const errorMsg = e instanceof Error ? e.message : String(e);
      if (e instanceof Error && (e.name === "TimeoutError" || e.name === "AbortError")) throw new Error("AI provider request timed out after 120 seconds.");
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
