import { getOAuthCallbackUrl } from "./config";

export interface GitHubProfile {
  id: number;
  login: string;
  name: string | null;
  avatar_url: string | null;
  email: string | null;
}

interface GitHubEmail {
  email: string;
  primary: boolean;
  verified: boolean;
  visibility: string | null;
}

export function getGitHubAuthUrl(state: string): string {
  const params = new URLSearchParams({
    client_id: process.env.GITHUB_CLIENT_ID!,
    redirect_uri: getOAuthCallbackUrl("github"),
    scope: "read:user user:email",
    state,
  });

  return `https://github.com/login/oauth/authorize?${params.toString()}`;
}

export async function exchangeGitHubCode(code: string): Promise<{
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
}> {
  const tokenRes = await fetch("https://github.com/login/oauth/access_token", {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: new URLSearchParams({
      code,
      client_id: process.env.GITHUB_CLIENT_ID!,
      client_secret: process.env.GITHUB_CLIENT_SECRET!,
      redirect_uri: getOAuthCallbackUrl("github"),
    }),
  });

  if (!tokenRes.ok) {
    throw new Error("Failed to exchange GitHub authorization code");
  }

  const tokenData = (await tokenRes.json()) as { access_token?: string; error?: string };
  if (!tokenData.access_token) {
    throw new Error(tokenData.error || "GitHub token response missing access_token");
  }

  const profileRes = await fetch("https://api.github.com/user", {
    headers: {
      Authorization: `Bearer ${tokenData.access_token}`,
      Accept: "application/vnd.github+json",
      "User-Agent": "PromptForge",
    },
  });

  if (!profileRes.ok) {
    throw new Error("Failed to fetch GitHub user profile");
  }

  const profile = (await profileRes.json()) as GitHubProfile;
  let email = profile.email;

  if (!email) {
    const emailsRes = await fetch("https://api.github.com/user/emails", {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        Accept: "application/vnd.github+json",
        "User-Agent": "PromptForge",
      },
    });

    if (emailsRes.ok) {
      const emails = (await emailsRes.json()) as GitHubEmail[];
      email =
        emails.find((entry) => entry.primary && entry.verified)?.email ||
        emails.find((entry) => entry.verified)?.email ||
        emails[0]?.email ||
        null;
    }
  }

  if (!email) {
    throw new Error(
      "GitHub account has no public email. Enable email visibility in GitHub settings.",
    );
  }

  return {
    id: String(profile.id),
    email,
    name: profile.name || profile.login,
    avatarUrl: profile.avatar_url,
  };
}
