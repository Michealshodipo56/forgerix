/** Strip accidental URL pastes and prefer an embedded OpenRouter key when present. */
export function sanitizeApiKey(raw: string): string {
  const trimmed = raw.trim();
  const openRouterV1 = trimmed.match(/sk-or-v1-[A-Za-z0-9_-]+/);
  if (openRouterV1) return openRouterV1[0];
  const openRouter = trimmed.match(/sk-or-[A-Za-z0-9_-]+/);
  if (openRouter) return openRouter[0];

  const embeddedOpenRouter = trimmed.match(/openrouter\.ai\/keys([a-z0-9_-]+)/i);
  if (embeddedOpenRouter) {
    const body = embeddedOpenRouter[1];
    if (body.startsWith("sk-or")) return body;
    return `sk-or-v1-${body}`;
  }

  const stripped = trimmed.replace(/https?:\/\/\S+/gi, "").trim();
  if (stripped !== trimmed) {
    const nestedV1 = stripped.match(/sk-or-v1-[A-Za-z0-9_-]+/);
    if (nestedV1) return nestedV1[0];
    const nested = stripped.match(/sk-or-[A-Za-z0-9_-]+/);
    if (nested) return nested[0];
  }

  return stripped;
}
