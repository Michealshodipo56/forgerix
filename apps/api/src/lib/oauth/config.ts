export type OAuthProvider = "google" | "github";

export function getWebUrl(): string {
  return (process.env.WEB_URL || "http://localhost:3000").replace(/\/+$/, "");
}

export function getApiPublicUrl(): string {
  const raw =
    process.env.API_PUBLIC_URL ||
    process.env.PUBLIC_API_URL ||
    `http://localhost:${process.env.PORT || "3001"}`;

  return raw.replace(/\/+$/, "");
}

export function getOAuthCallbackUrl(provider: OAuthProvider): string {
  return `${getApiPublicUrl()}/api/v1/auth/oauth/${provider}/callback`;
}

export function isGoogleOAuthConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

export function isGitHubOAuthConfigured(): boolean {
  return Boolean(process.env.GITHUB_CLIENT_ID && process.env.GITHUB_CLIENT_SECRET);
}

export function isOAuthProviderConfigured(provider: OAuthProvider): boolean {
  return provider === "google"
    ? isGoogleOAuthConfigured()
    : isGitHubOAuthConfigured();
}
