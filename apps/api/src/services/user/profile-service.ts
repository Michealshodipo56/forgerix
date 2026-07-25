import fs from "fs/promises";
import path from "path";

import { hash, compare } from "bcrypt";
import { eq, and, ne } from "drizzle-orm";

import { db } from "../../db";
import { users } from "../../db/schema";

const AVATAR_DIR = path.join(process.cwd(), "uploads", "avatars");
const ALLOWED_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  role: string | null;
  emailVerified: boolean | null;
  authProvider: string;
  createdAt: Date | null;
  updatedAt: Date | null;
  lastLoginAt: Date | null;
}

function toProfile(user: typeof users.$inferSelect): UserProfile {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    avatarUrl: user.avatarUrl,
    role: user.role,
    emailVerified: user.emailVerified,
    authProvider: user.authProvider,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
    lastLoginAt: user.lastLoginAt,
  };
}

export class ProfileService {
  async getProfile(userId: string): Promise<UserProfile | null> {
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    return user ? toProfile(user) : null;
  }

  async updateProfile(
    userId: string,
    data: { name?: string; email?: string },
  ): Promise<UserProfile> {
    if (data.email) {
      const [existing] = await db
        .select({ id: users.id })
        .from(users)
        .where(and(eq(users.email, data.email), ne(users.id, userId)))
        .limit(1);

      if (existing) {
        throw new Error("Email already in use");
      }
    }

    const [updated] = await db
      .update(users)
      .set({
        ...(data.name !== undefined && { name: data.name }),
        ...(data.email !== undefined && { email: data.email }),
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId))
      .returning();

    if (!updated) throw new Error("User not found");
    return toProfile(updated);
  }

  async changePassword(
    userId: string,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const [user] = await db
      .select({ passwordHash: users.passwordHash })
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user?.passwordHash) {
      throw new Error("Password login is not available for this account");
    }

    const valid = await compare(currentPassword, user.passwordHash);
    if (!valid) {
      throw new Error("Current password is incorrect");
    }

    const passwordHash = await hash(newPassword, 10);
    await db
      .update(users)
      .set({ passwordHash, updatedAt: new Date() })
      .where(eq(users.id, userId));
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
        await fs.unlink(path.join(AVATAR_DIR, `${userId}.${oldExt}`)).catch(() => {});
      }
    }

    await fs.writeFile(filePath, buffer);

    const avatarUrl = `/api/v1/avatars/${filename}?v=${Date.now()}`;

    const [updated] = await db
      .update(users)
      .set({ avatarUrl, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();

    if (!updated) throw new Error("User not found");
    return toProfile(updated);
  }

  async deleteAvatar(userId: string): Promise<UserProfile> {
    for (const ext of ["jpg", "jpeg", "png", "webp"]) {
      await fs.unlink(path.join(AVATAR_DIR, `${userId}.${ext}`)).catch(() => {});
    }

    const [updated] = await db
      .update(users)
      .set({ avatarUrl: null, updatedAt: new Date() })
      .where(eq(users.id, userId))
      .returning();

    if (!updated) throw new Error("User not found");
    return toProfile(updated);
  }

  getAvatarPath(filename: string): string | null {
    const safe = path.basename(filename);
    if (!/^[\w-]+\.(jpg|jpeg|png|webp)$/i.test(safe)) return null;
    return path.join(AVATAR_DIR, safe);
  }
}

export const profileService = new ProfileService();
