"use client";

import { useRouter } from "next/navigation";
import React, { useEffect, useState, useCallback } from "react";

import { clearAuthToken, setAuthToken } from "@/lib/api/client";
import { profileApi } from "@/lib/api/profile";
import { authClient } from "@/lib/auth/client";
import { AuthContext, type User, type Session } from "@/lib/auth";
import { setMonitoringUser } from "@/lib/monitoring";

interface AuthProviderProps {
  children: React.ReactNode;
}

async function syncBearerTokenFromSession(): Promise<boolean> {
  try {
    if (typeof authClient.token !== "function") return false;
    const result = await authClient.token();
    // BetterFetchResponse: { data: { token: string } }
    const token =
      result?.data?.token ??
      (typeof result?.data === "string" ? result.data : null);
    if (typeof token === "string" && token.length > 0) {
      setAuthToken(token);
      return true;
    }
    // Retry once after a short delay (session propagation race)
    await new Promise((r) => setTimeout(r, 800));
    const retry = await authClient.token();
    const retryToken =
      retry?.data?.token ??
      (typeof retry?.data === "string" ? retry.data : null);
    if (typeof retryToken === "string" && retryToken.length > 0) {
      setAuthToken(retryToken);
      return true;
    }
  } catch {
    // Session may not expose a JWT yet
  }
  return false;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [syncedAvatarUrl, setSyncedAvatarUrl] = useState<string | null>(null);
  const router = useRouter();

  // Use the Neon Auth / better-auth reactive session hook
  const { data: sessionData, isPending: loading } = authClient.useSession();

  const neonUser = sessionData?.user ?? null;

  // Google only captures the avatar at first account creation, not on later
  // logins or when Google is linked to an existing account — sync it so a
  // Google login always reflects that Google account's current picture. The
  // synced value overrides the (possibly stale/cached) session field so this
  // takes effect immediately, without waiting on a session refetch.
  useEffect(() => {
    if (!neonUser) {
      setSyncedAvatarUrl(null);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const { imageUrl } = await profileApi.syncGoogleAvatar();
        if (!cancelled && imageUrl) setSyncedAvatarUrl(imageUrl);
      } catch {
        // No linked Google account, or the API isn't reachable yet — not fatal.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [neonUser?.id]);

  const avatarUrl = syncedAvatarUrl ?? neonUser?.image ?? null;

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

  // Keep a bearer JWT in localStorage whenever the Neon session is active.
  // Fire on every render where user exists (not just ID change) so stale tokens
  // get replaced after a re-authentication without a full page reload.
  useEffect(() => {
    if (user) {
      void syncBearerTokenFromSession();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.id, sessionData]);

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
        // Ensure the JWT is cached before navigating so the first API call succeeds
        const synced = await syncBearerTokenFromSession();
        if (!synced) {
          // Give the session one more moment to propagate
          await new Promise((r) => setTimeout(r, 500));
          await syncBearerTokenFromSession();
        }
        router.push("/dashboard");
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
        const synced = await syncBearerTokenFromSession();
        if (!synced) {
          await new Promise((r) => setTimeout(r, 500));
          await syncBearerTokenFromSession();
        }
        router.push("/dashboard");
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
    await authClient.signOut();
    clearAuthToken();
    router.push("/login");
  }, [router]);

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
