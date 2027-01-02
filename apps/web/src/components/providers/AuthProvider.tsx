"use client";

import { useRouter } from "next/navigation";
import React, { useEffect, useState, useCallback, useRef } from "react";

import { clearLegacyAuthTokens } from "@/lib/api/client";
import { profileApi } from "@/lib/api/profile";
import { authClient } from "@/lib/auth/client";
import { AuthContext, type User, type Session } from "@/lib/auth";
import { setMonitoringUser } from "@/lib/monitoring";

interface AuthProviderProps {
  children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncedAvatar, setSyncedAvatar] = useState<{ userId: string; url: string } | null>(null);
  const [profileAvatar, setProfileAvatarState] = useState<{ userId: string; url: string | null } | null>(null);
  const avatarRevision = useRef(0);
  const setProfileAvatar = useCallback((userId: string, url: string | null) => {
    avatarRevision.current++;
    setProfileAvatarState({ userId, url });
  }, []);
  const router = useRouter();

  // Use the Neon Auth / better-auth reactive session hook
  const { data: sessionData, isPending: loading } = authClient.useSession();

  useEffect(() => {
    // Remove JWTs left by the old client implementation. Neon Auth's HttpOnly
    // session cookie, not a browser-stored access token, owns persistence.
    clearLegacyAuthTokens();
  }, []);

  const neonUser = sessionData?.user ?? null;

  // Google only captures the avatar at first account creation, not on later
  // logins or when Google is linked to an existing account — sync it so a
  // Google login always reflects that Google account's current picture. The
  // synced value overrides the (possibly stale/cached) session field so this
  // takes effect immediately, without waiting on a session refetch.
  useEffect(() => {
    if (!neonUser) {
      setSyncedAvatar(null);
      setProfileAvatarState(null);
      return;
    }
    let cancelled = false;
    const revision = avatarRevision.current;
    void (async () => {
      let appAvatar: string | null | undefined;
      try {
        const { imageUrl, avatarUrl } = await profileApi.syncGoogleAvatar();
        if (!cancelled && imageUrl) setSyncedAvatar({ userId: neonUser.id, url: imageUrl });
        appAvatar = avatarUrl;
      } catch {
        // Google identity sync is optional; still try the app-owned profile.
      }
      if (cancelled) return;
      // Compatibility with an older Oracle backend until it is redeployed.
      if (appAvatar === undefined) {
        try { appAvatar = (await profileApi.getProfile()).avatarUrl; } catch { return; }
      }
      if (!cancelled && revision === avatarRevision.current) {
        setProfileAvatarState({ userId: neonUser.id, url: appAvatar });
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [neonUser?.id]);

  const avatarUrl = (profileAvatar?.userId === neonUser?.id ? profileAvatar?.url : null) ?? (syncedAvatar?.userId === neonUser?.id ? syncedAvatar?.url : null) ?? neonUser?.image ?? null;

  const user: User | null = neonUser
    ? {
        id: neonUser.id,
        email: neonUser.email,
        name: neonUser.name,
        avatarUrl,
        image: avatarUrl,
        emailVerified: neonUser.emailVerified,
        createdAt: neonUser.createdAt?.toString() ?? null,
        updatedAt: neonUser.updatedAt?.toString() ?? null,
      }
    : null;

  const session: Session | null = user ? { user } : null;

  // Sync user to monitoring
  useEffect(() => {
    if (user) {
      setMonitoringUser({ id: user.id, email: user.email });
    } else {
      setMonitoringUser(null);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id]);

  const setUser = useCallback((_u: User | null) => {
    // Session is reactive via Neon Auth; this is a no-op kept for API compatibility
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const login = useCallback(
    async (email: string, password: string) => {
      setSubmitting(true);
      setError(null);
      try {
        let result = await authClient.signIn.email({
          email,
          password,
          callbackURL: "/dashboard",
        });
        if (result?.error && result.error.message?.includes("callbackURL")) {
          // Retry without callbackURL parameter if backend origin validation rejects relative/absolute callback
          result = await authClient.signIn.email({
            email,
            password,
          });
        }
        if (result?.error) {
          setError(result.error.message ?? "Sign-in failed");
          setSubmitting(false);
          throw new Error(result.error.message);
        }
        router.replace("/dashboard");
      } catch (err) {
        if (!error) {
          const msg = err instanceof Error ? err.message : "Sign-in failed";
          setError(msg);
        }
        setSubmitting(false);
        throw err;
      }
      setSubmitting(false);
    },
    [router, error],
  );

  const register = useCallback(
    async (email: string, password: string, name: string) => {
      setSubmitting(true);
      setError(null);
      try {
        let result = await authClient.signUp.email({
          email,
          password,
          name,
          callbackURL: "/dashboard",
        });
        if (result?.error && result.error.message?.includes("callbackURL")) {
          result = await authClient.signUp.email({
            email,
            password,
            name,
          });
        }
        if (result?.error) {
          setError(result.error.message ?? "Registration failed");
          setSubmitting(false);
          throw new Error(result.error.message);
        }
        router.replace("/dashboard");
      } catch (err) {
        if (!error) {
          const msg = err instanceof Error ? err.message : "Registration failed";
          setError(msg);
        }
        setSubmitting(false);
        throw err;
      }
      setSubmitting(false);
    },
    [router, error],
  );

  const logout = useCallback(async () => {
    const result = await authClient.signOut();
    if (result?.error) {
      throw new Error(result.error.message ?? "Could not sign out");
    }
    clearLegacyAuthTokens();
    // A full navigation drops all in-memory project/user data, and replace
    // prevents returning to the protected page from this history entry.
    window.location.replace("/");
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    setSubmitting(true);
    setError(null);
    try {
      const { error: err } = await authClient.forgetPassword.emailOtp({
        email,
      });
      if (err) {
        const msg = err.message ?? "Could not send reset code";
        setError(msg);
        throw new Error(msg);
      }
    } finally {
      setSubmitting(false);
    }
  }, []);

  const confirmPasswordReset = useCallback(
    async (email: string, otp: string, password: string) => {
      setSubmitting(true);
      setError(null);
      try {
        const { error: err } = await authClient.emailOtp.resetPassword({
          email,
          otp,
          password,
        });
        if (err) {
          const msg = err.message ?? "Could not reset password";
          setError(msg);
          throw new Error(msg);
        }
      } finally {
        setSubmitting(false);
      }
    },
    [],
  );

  const refreshUser = useCallback(async (): Promise<User | null> => {
    return user;
  }, [user]);

  const updateProfile = useCallback(
    async (data: Partial<User>): Promise<User> => {
      // TODO: wire to API when profile endpoint supports it
      return { ...user, ...data };
    },
    [user],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        session,
        loading,
        submitting,
        error,
        clearError,
        setUser,
        setProfileAvatar,
        login,
        register,
        logout,
        resetPassword,
        confirmPasswordReset,
        refreshUser,
        updateProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
