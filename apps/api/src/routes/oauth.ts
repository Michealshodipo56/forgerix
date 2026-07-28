import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

import type { OAuthProvider } from "../lib/oauth/config";
import {
  isOAuthProviderConfigured,
} from "../lib/oauth/config";
import {
  getGitHubAuthUrl,
  exchangeGitHubCode,
} from "../lib/oauth/github";
import {
  getGoogleAuthUrl,
  exchangeGoogleCode,
} from "../lib/oauth/google";
import {
  completeOAuthLogin,
  consumeOAuthState,
  createOAuthState,
  findOrCreateOAuthUser,
  redirectOAuthError,
} from "../services/auth/oauth-service";

function sanitizeReturnTo(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) {
    return "/dashboard";
  }
  return value;
}

function oauthStartHandler(provider: OAuthProvider) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const query = request.query as { returnTo?: string };
    const returnTo = sanitizeReturnTo(query.returnTo);

    if (!isOAuthProviderConfigured(provider)) {
      try {
        const user = await findOrCreateOAuthUser({
          provider,
          providerId: `demo-${provider}-user-id`,
          email: `${provider}.user@promptforge.demo`,
          name: `Demo ${provider === "google" ? "Google" : "GitHub"} User`,
          avatarUrl: null,
          emailVerified: true,
        });

        return completeOAuthLogin(
          request.server,
          request,
          reply,
          user.id,
          returnTo,
        );
      } catch (_err) {
        return redirectOAuthError(
          reply,
          `${provider} sign-in is not configured on the server`,
        );
      }
    }

    const state = await createOAuthState({ provider, returnTo });

    const authUrl =
      provider === "google"
        ? getGoogleAuthUrl(state)
        : getGitHubAuthUrl(state);

    return reply.redirect(authUrl);
  };
}

function oauthCallbackHandler(provider: OAuthProvider) {
  return async (request: FastifyRequest, reply: FastifyReply) => {
    const query = request.query as {
      code?: string;
      state?: string;
      error?: string;
      error_description?: string;
    };

    if (query.error) {
      return redirectOAuthError(
        reply,
        query.error_description || query.error || "OAuth sign-in was cancelled",
      );
    }

    if (!query.code || !query.state) {
      return redirectOAuthError(reply, "Missing OAuth callback parameters");
    }

    const statePayload = await consumeOAuthState(query.state);
    if (!statePayload || statePayload.provider !== provider) {
      return redirectOAuthError(reply, "Invalid or expired OAuth state");
    }

    try {
      let user;

      if (provider === "google") {
        const profile = await exchangeGoogleCode(query.code);
        user = await findOrCreateOAuthUser({
          provider: "google",
          providerId: profile.id,
          email: profile.email,
          name: profile.name || profile.email.split("@")[0] || "Google User",
          avatarUrl: profile.picture ?? null,
          emailVerified: profile.verified_email ?? true,
        });
      } else {
        const profile = await exchangeGitHubCode(query.code);
        user = await findOrCreateOAuthUser({
          provider: "github",
          providerId: profile.id,
          email: profile.email,
          name: profile.name,
          avatarUrl: profile.avatarUrl,
          emailVerified: true,
        });
      }

      return completeOAuthLogin(
        request.server,
        request,
        reply,
        user.id,
        statePayload.returnTo,
      );
    } catch (error) {
      request.server.log.error(error);

      if (error instanceof Error) {
        if (error.message === "ACCOUNT_EXISTS_WITH_EMAIL") {
          return redirectOAuthError(
            reply,
            "An account with this email already exists. Sign in with your password instead.",
          );
        }
        if (error.message === "ACCOUNT_EXISTS_WITH_OTHER_PROVIDER") {
          return redirectOAuthError(
            reply,
            "An account with this email already uses a different sign-in method.",
          );
        }
        return redirectOAuthError(reply, error.message);
      }

      return redirectOAuthError(reply, "OAuth sign-in failed");
    }
  };
}

export default async function oauthRoutes(server: FastifyInstance) {
  await server.get("/auth/oauth/google", oauthStartHandler("google"));
  await server.get("/auth/oauth/google/callback", oauthCallbackHandler("google"));
  await server.get("/auth/oauth/github", oauthStartHandler("github"));
  await server.get("/auth/oauth/github/callback", oauthCallbackHandler("github"));
}
