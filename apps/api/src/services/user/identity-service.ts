import { eq, sql } from "drizzle-orm";

import { db } from "../../db";
import { userProfiles } from "../../db/schema";

export interface UserIdentity {
  id: string;
  name: string | null;
  email: string | null;
}

/**
 * Reads core identity (name/email) from Neon Auth's managed
 * `neon_auth.users_sync` table — the single source of truth for user identity.
 * We never store a parallel copy. Returns null if the user has not synced yet or
 * has been deleted.
 */
export async function getUserIdentity(
  userId: string,
): Promise<UserIdentity | null> {
  const rows = (await db.execute(sql`
    select id, name, email
    from neon_auth.users_sync
    where id = ${userId} and deleted_at is null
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
