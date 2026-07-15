import { and, eq } from "drizzle-orm";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { nanoid } from "nanoid";

import { db } from "../../db";
import { users } from "../../db/schema";
import type { OAuthProvider } from "../../lib/oauth/config";
import { getWebUrl } from "../../lib/oauth/config";
import { redis } from "../../redis";
import { createSession } from "../user";

const OAUTH_STATE_TTL_SECONDS = 600;

export type OAuthStatePayload = {
  provider: OAuthProvider;
  returnTo: string;
};

export async function createOAuthState(payload: OAuthStatePayload): Promise<string> {
  const state = nanoid(32);
  await redis.setex(
    `oauth:state:${state}`,
    OAUTH_STATE_TTL_SECONDS,
    JSON.stringify(payload),
  );
  return state;
}

export async function consumeOAuthState(state: string): Promise<OAuthStatePayload | null> {
  const key = `oauth:state:${state}`;
  const raw = await redis.get(key);
  if (!raw) return null;
  await redis.del(key);
  return JSON.parse(raw) as OAuthStatePayload;
}

function clientIp(request: FastifyRequest): string {
  const forwarded = request.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.length > 0) {
    return forwarded.split(",")[0]?.trim() || request.ip;
  }
  return request.ip;
}

export async function findOrCreateOAuthUser(input: {
  provider: OAuthProvider;
  providerId: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
  emailVerified?: boolean;
}) {
  const [existingProviderUser] = await db
    .select()
    .from(users)
    .where(
      and(
        eq(users.authProvider, input.provider),
        eq(users.authProviderId, input.providerId),
      ),
    )
    .limit(1);

  if (existingProviderUser) {
    const [updated] = await db
      .update(users)
      .set({
        lastLoginAt: new Date(),
        updatedAt: new Date(),
        name: input.name || existingProviderUser.name,
        avatarUrl: input.avatarUrl ?? existingProviderUser.avatarUrl,
        emailVerified: input.emailVerified ?? existingProviderUser.emailVerified,
      })
      .where(eq(users.id, existingProviderUser.id))
      .returning();

    return updated!;
  }

  const [existingEmailUser] = await db
    .select()
    .from(users)
    .where(eq(users.email, input.email.toLowerCase()))
    .limit(1);

  if (existingEmailUser) {
    if (existingEmailUser.authProvider === "email" && existingEmailUser.passwordHash) {
      throw new Error("ACCOUNT_EXISTS_WITH_EMAIL");
    }

    if (
      existingEmailUser.authProvider !== input.provider ||
      existingEmailUser.authProviderId !== input.providerId
    ) {
      throw new Error("ACCOUNT_EXISTS_WITH_OTHER_PROVIDER");
    }
  }

  const [created] = await db
    .insert(users)
    .values({
      email: input.email.toLowerCase(),
      name: input.name,
      avatarUrl: input.avatarUrl,
      authProvider: input.provider,
      authProviderId: input.providerId,
      emailVerified: input.emailVerified ?? true,
      passwordHash: null,
      lastLoginAt: new Date(),
    })
    .returning();

  return created!;
}

export async function completeOAuthLogin(
  server: FastifyInstance,
  request: FastifyRequest,
  reply: FastifyReply,
  userId: string,
  returnTo: string,
) {
  const [user] = await db
    .select({
      id: users.id,
      email: users.email,
      name: users.name,
      avatarUrl: users.avatarUrl,
      role: users.role,
      emailVerified: users.emailVerified,
      authProvider: users.authProvider,
      createdAt: users.createdAt,
      updatedAt: users.updatedAt,
      lastLoginAt: users.lastLoginAt,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user) {
    redirectOAuthError(reply, "User not found after OAuth sign-in");
    return;
  }

  const accessToken = server.jwt.sign({ sub: user.id }, { expiresIn: "15m" });
  const refreshToken = server.jwt.sign(
    { sub: user.id, type: "refresh" },
    { expiresIn: "7d" },
  );

  await createSession(
    user.id,
    refreshToken,
    clientIp(request),
    String(request.headers["user-agent"] || ""),
  );

  void reply.setCookie("refreshToken", refreshToken, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  const safeReturnTo = returnTo.startsWith("/") ? returnTo : "/dashboard";
  const callbackUrl = new URL("/auth/callback", getWebUrl());
  callbackUrl.searchParams.set("accessToken", accessToken);
  callbackUrl.searchParams.set("returnTo", safeReturnTo);

  return reply.redirect(callbackUrl.toString());
}

export function redirectOAuthError(reply: FastifyReply, message: string) {
  const callbackUrl = new URL("/auth/callback", getWebUrl());
  callbackUrl.searchParams.set("error", message);
  return reply.redirect(callbackUrl.toString());
}
