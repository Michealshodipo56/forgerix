import { decodeJwt } from "jose";
import { eq, sql } from "drizzle-orm";

import { db } from "../../db";
import { userProfiles } from "../../db/schema";

export interface UserIdentity {
  id: string;
  name: string | null;
  email: string | null;
}

/**
 * Reads core identity (name/email) from Neon Auth's managed `neon_auth.user`
 * table (the live Better Auth schema Neon Auth runs against this database) —
 * the single source of truth for user identity. We never store a parallel
 * copy. Returns null if the user doesn't exist.
 */
export async function getUserIdentity(
  userId: string,
): Promise<UserIdentity | null> {
  const rows = (await db.execute(sql`
    select id, name, email
    from neon_auth."user"
    where id = ${userId}
    limit 1
  `)) as unknown as Array<{
    id: string;
    name: string | null;
    email: string | null;
  }>;

  const row = rows[0];
  return row
    ? { id: row.id, name: row.name ?? null, email: row.email ?? null }
    : null;
}

/**
 * Better Auth only captures an OAuth provider's profile picture when an
 * account is first *created* via that provider — linking Google to an
 * already-existing account never backfills `neon_auth.user.image`, and it's
 * never refreshed on later Google sign-ins either. This reads the `picture`
 * claim out of the linked Google account's ID token (which Neon Auth already
 * refreshes on every Google sign-in) and syncs it onto the user row, so a
 * Google login always ends up showing that Google account's current avatar.
 * Returns the picture URL (existing or newly synced), or null if there's no
 * linked Google account / no picture claim.
 */
export async function syncGoogleAvatar(userId: string): Promise<string | null> {
  const accountRows = (await db.execute(sql`
    select "idToken" from neon_auth."account"
    where "userId" = ${userId} and "providerId" = 'google'
    limit 1
  `)) as unknown as Array<{ idToken: string | null }>;

  const idToken = accountRows[0]?.idToken;
  if (!idToken) return null;

  let picture: string | undefined;
  try {
    const payload = decodeJwt(idToken);
    picture = typeof payload.picture === "string" ? payload.picture : undefined;
  } catch {
    return null;
  }
  if (!picture) return null;

  const userRows = (await db.execute(sql`
    select image from neon_auth."user" where id = ${userId} limit 1
  `)) as unknown as Array<{ image: string | null }>;

  if (userRows[0]?.image === picture) return picture;

  await db.execute(sql`
    update neon_auth."user" set image = ${picture}, "updatedAt" = now()
    where id = ${userId}
  `);

  return picture;
}

/**
 * Ensures a `user_profiles` row exists for this user (created lazily on first
 * authenticated access) and returns it. Safe against concurrent creation.
 */
export async function ensureUserProfile(userId: string) {
  const [existing] = await db
    .select()
    .from(userProfiles)
    .where(eq(userProfiles.userId, userId))
    .limit(1);
  if (existing) return existing;

  const [created] = await db
    .insert(userProfiles)
    .values({ userId })
    .onConflictDoNothing()
    .returning();
  if (created) return created;

  // Lost a create race with a concurrent request — read the row it inserted.
  const [row] = await db
    .select()
    .from(userProfiles)
    .where(eq(userProfiles.userId, userId))
    .limit(1);
  return row;
}
