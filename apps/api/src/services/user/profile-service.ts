import fs from "fs/promises";
import path from "path";

import { eq } from "drizzle-orm";

import { db } from "../../db";
import { userProfiles } from "../../db/schema";

import {
  getUserIdentity,
  ensureUserProfile,
  type UserIdentity,
} from "./identity-service";

const AVATAR_DIR = path.join(process.cwd(), "uploads", "avatars");
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

/**
 * A user's profile = Neon Auth identity (id/name/email, read-only) merged with
 * this app's `user_profiles` extension (role, title, avatar). Name and email are
 * owned by Neon Auth and must be changed there, not here.
 */
export interface UserProfile {
  id: string;
  email: string | null;
  name: string | null;
  avatarUrl: string | null;
  role: string | null;
  title: string | null;
  plan: string;
  emailVerified: boolean | null;
  authProvider: string;
  createdAt: Date | null;
  updatedAt: Date | null;
  lastLoginAt: Date | null;
}

type ProfileRow = typeof userProfiles.$inferSelect;

function toProfile(identity: UserIdentity, profile: ProfileRow): UserProfile {
  return {
    id: identity.id,
    email: identity.email,
    name: identity.name,
    avatarUrl: profile.avatarUrl,
    role: profile.role,
    title: profile.title,
    plan: profile.plan,
    // Identity verification / last-login are owned by Neon Auth, not surfaced here.
    emailVerified: null,
    authProvider: "neon",
    createdAt: profile.createdAt,
    updatedAt: profile.updatedAt,
    lastLoginAt: null,
  };
}

export class ProfileService {
  async getProfile(userId: string): Promise<UserProfile | null> {
    const identity = await getUserIdentity(userId);
    if (!identity) return null;
    const profile = await ensureUserProfile(userId);
    return toProfile(identity, profile);
  }

  /**
   * Updates app-owned profile fields (currently `title`). Name and email are
   * managed by Neon Auth and are ignored here — change them via the Neon Auth
   * client on the web instead.
   */
  async updateProfile(
    userId: string,
    data: { name?: string; email?: string; title?: string },
  ): Promise<UserProfile> {
    const identity = await getUserIdentity(userId);
    if (!identity) throw new Error("User not found");

    await ensureUserProfile(userId);

    if (data.title !== undefined) {
      await db
        .update(userProfiles)
        .set({ title: data.title, updatedAt: new Date() })
        .where(eq(userProfiles.userId, userId));
    }

    const profile = await ensureUserProfile(userId);
    return toProfile(identity, profile);
  }

  async saveAvatar(
    userId: string,
    buffer: Buffer,
    mimetype: string,
  ): Promise<UserProfile> {
    if (!ALLOWED_MIME.has(mimetype)) {
      throw new Error("Only JPEG, PNG, and WebP images are allowed");
    }

    if (buffer.length > MAX_AVATAR_BYTES) {
      throw new Error("Avatar must be 2MB or smaller");
    }

    const identity = await getUserIdentity(userId);
    if (!identity) throw new Error("User not found");

    await ensureUserProfile(userId);
    await fs.mkdir(AVATAR_DIR, { recursive: true });

    const ext =
      mimetype === "image/png"
        ? "png"
        : mimetype === "image/webp"
          ? "webp"
          : "jpg";

    const filename = `${userId}.${ext}`;
    const filePath = path.join(AVATAR_DIR, filename);

    // Remove other extensions for this user
    for (const oldExt of ["jpg", "jpeg", "png", "webp"]) {
      if (oldExt !== ext) {
        await fs
          .unlink(path.join(AVATAR_DIR, `${userId}.${oldExt}`))
          .catch(() => {});
      }
    }

    await fs.writeFile(filePath, buffer);

    const avatarUrl = `/api/v1/avatars/${filename}?v=${Date.now()}`;

    const [profile] = await db
      .update(userProfiles)
      .set({ avatarUrl, updatedAt: new Date() })
      .where(eq(userProfiles.userId, userId))
      .returning();

    return toProfile(identity, profile);
  }

  async deleteAvatar(userId: string): Promise<UserProfile> {
    const identity = await getUserIdentity(userId);
    if (!identity) throw new Error("User not found");

    await ensureUserProfile(userId);

    for (const ext of ["jpg", "jpeg", "png", "webp"]) {
      await fs.unlink(path.join(AVATAR_DIR, `${userId}.${ext}`)).catch(() => {});
    }

    const [profile] = await db
      .update(userProfiles)
      .set({ avatarUrl: null, updatedAt: new Date() })
      .where(eq(userProfiles.userId, userId))
      .returning();

    return toProfile(identity, profile);
  }

  getAvatarPath(filename: string): string | null {
    const safe = path.basename(filename);
    if (!/^[\w-]+\.(jpg|jpeg|png|webp)$/i.test(safe)) return null;
    return path.join(AVATAR_DIR, safe);
  }
}

export const profileService = new ProfileService();
