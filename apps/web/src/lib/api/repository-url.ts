/** Only link to the requested provider's HTTPS repository pages. */
export function safeRepositoryUrl(value: unknown, provider: "github" | "gitlab"): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.hostname !== `${provider}.com` || url.username || url.password || url.port || url.search || url.hash) return null;
    if (url.pathname.split("/").filter(Boolean).length < 2) return null;
    return url.href;
  } catch { return null; }
}
