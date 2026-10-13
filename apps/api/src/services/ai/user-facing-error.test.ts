import { describe, expect, it } from "vitest";

import { toUserFacingAIError } from "./user-facing-error";

describe("toUserFacingAIError", () => {
  it("turns exhausted OpenAI credit errors into actionable guidance", () => {
    expect(toUserFacingAIError(new Error(
      "OpenAI API Rate Limit Exceeded: You have no credits remaining. Add credits at https://example.test/billing",
    ))).toBe(
      "OpenAI has no API credits remaining. Add credits or choose another funded API key in Agents / API, then try again.",
    );
  });

  it("explains invalid keys without returning provider internals", () => {
    expect(toUserFacingAIError("API Unauthorized / Invalid Key: invalid token"))
      .toBe("The AI provider API key was rejected. Replace it in Agents / API with a valid key, then try again.");
  });

  it("distinguishes temporary rate limiting from exhausted credits", () => {
    expect(toUserFacingAIError("Groq API Rate Limit Exceeded: too many requests"))
      .toBe("Groq is temporarily rate-limiting requests. Wait a moment or choose another provider, then try again.");
  });
});
