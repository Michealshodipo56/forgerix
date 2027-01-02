"use client";

import { authClient } from "@/lib/auth/client";

import { prepareAvatar } from "./avatar-thumbnail";

import {
  apiCall,
  resolveAssetUrl,
} from "./client";

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  role: string | null;
  /** Job title / headline shown under the display name. */
  title: string | null;
  plan: string;
  emailVerified: boolean | null;
  authProvider: string;
  createdAt: string | null;
  updatedAt: string | null;
  lastLoginAt: string | null;
}

export interface UserSession {
  id: string;
  deviceName: string;
  ipAddress: string;
  createdAt: string;
  lastActiveAt: string;
  isCurrent: boolean;
}

export function getAvatarUrl(profile: Pick<UserProfile, "avatarUrl">): string | null {
  return resolveAssetUrl(profile.avatarUrl);
}

function sessionDeviceName(userAgent?: string | null): string {
  if (!userAgent) return "Unknown device";
  if (/iPhone|Android|Mobile/i.test(userAgent)) return "Mobile device";
  if (/Mac OS/i.test(userAgent)) return "Mac";
  if (/Windows/i.test(userAgent)) return "Windows PC";
  if (/Linux/i.test(userAgent)) return "Linux";
  return "Web browser";
}

export const profileApi = {
  async getProfile(): Promise<UserProfile> {
    const res = await apiCall<{ user: UserProfile }>("/auth/profile");
    return res.user;
  },

  async updateProfile(data: {
    name?: string;
    email?: string;
    title?: string;
  }): Promise<UserProfile> {
    const res = await apiCall<{ user: UserProfile }>("/auth/profile", {
      method: "PATCH",
      body: JSON.stringify(data),
    });
    return res.user;
  },

  async syncGoogleAvatar(): Promise<{ imageUrl: string | null; avatarUrl?: string | null }> {
    return apiCall<{ imageUrl: string | null; avatarUrl?: string | null }>("/auth/sync-google-avatar", {
      method: "POST",
    });
  },

  async changePassword(
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    await apiCall("/auth/change-password", {
      method: "POST",
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  },

  async uploadAvatar(file: File): Promise<UserProfile> {
    const formData = new FormData();
    formData.append("file", await prepareAvatar(file));

    try {
      const res = await apiCall<{ user: UserProfile }>("/auth/avatar-thumbnail", {
        method: "POST",
        body: formData,
      });
      return res.user;
    } catch (error) {
      if (error instanceof Error && /not found/i.test(error.message)) {
        throw new Error("The active backend needs an update before it can save durable profile pictures. Please try again later.");
      }
      throw error;
    }
  },

  async deleteAvatar(): Promise<UserProfile> {
    const res = await apiCall<{ user: UserProfile }>("/auth/avatar", {
      method: "DELETE",
    });
    return res.user;
  },

  async getSessions(): Promise<UserSession[]> {
    const [current, sessions] = await Promise.all([
      authClient.getSession(),
      authClient.listSessions(),
    ]);
    if (current.error || sessions.error || !current.data?.session) {
      throw new Error("Unable to load your active sessions.");
    }
    return (sessions.data ?? []).map((session) => ({
      id: session.id,
      deviceName: sessionDeviceName(session.userAgent),
      ipAddress: session.ipAddress || "Unknown IP",
      createdAt: new Date(session.createdAt).toISOString(),
      lastActiveAt: new Date(session.updatedAt).toISOString(),
      isCurrent: session.id === current.data.session.id,
    }));
  },

  async revokeSession(sessionId: string): Promise<void> {
    const [current, sessions] = await Promise.all([
      authClient.getSession(),
      authClient.listSessions(),
    ]);
    if (current.error || sessions.error || !current.data?.session) throw new Error("Unable to verify active sessions.");
    if (sessionId === current.data.session.id) throw new Error("Use Sign out for your current session.");
    const session = sessions.data?.find((item) => item.id === sessionId);
    if (!session) throw new Error("Session no longer exists.");
    const result = await authClient.revokeSession({ token: session.token });
    if (result.error || !result.data?.status) throw new Error("Unable to revoke session.");
  },

  async revokeOtherSessions(): Promise<number> {
    const sessions = await profileApi.getSessions();
    const result = await authClient.revokeOtherSessions();
    if (result.error || !result.data?.status) throw new Error("Unable to revoke sessions.");
    return sessions.filter((session) => !session.isCurrent).length;
  },
};

export { resolveAssetUrl };
