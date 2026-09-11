"use client";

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

  async syncGoogleAvatar(): Promise<{ imageUrl: string | null }> {
    return apiCall<{ imageUrl: string | null }>("/auth/sync-google-avatar", {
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
    formData.append("file", file);

    const res = await apiCall<{ user: UserProfile }>("/auth/avatar", {
      method: "POST",
      body: formData,
    });
    return res.user;
  },

  async deleteAvatar(): Promise<UserProfile> {
    const res = await apiCall<{ user: UserProfile }>("/auth/avatar", {
      method: "DELETE",
    });
    return res.user;
  },

  async getSessions(): Promise<UserSession[]> {
    const res = await apiCall<{ sessions: UserSession[] }>("/auth/sessions");
    return res.sessions;
  },

  async revokeSession(sessionId: string): Promise<void> {
    await apiCall(`/auth/sessions/${sessionId}`, { method: "DELETE" });
  },

  async revokeOtherSessions(): Promise<number> {
    const res = await apiCall<{ revoked: number }>("/auth/sessions", {
      method: "DELETE",
    });
    return res.revoked;
  },
};

export { resolveAssetUrl };
