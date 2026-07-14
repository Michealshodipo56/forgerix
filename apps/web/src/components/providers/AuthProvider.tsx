"use client";

import React, { useState, useCallback, useEffect } from "react";

import { AuthContext, useAuthState, authAPI, type User } from "@/lib/auth";
import { setMonitoringUser } from "@/lib/monitoring";

interface AuthProviderProps {
  children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const { setUser, refreshUser, user, ...authState } = useAuthState();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (user) {
      setMonitoringUser({ id: user.id, email: user.email });
    } else {
      setMonitoringUser(null);
    }
  }, [user]);

  const handleAuthAction = useCallback(
    async <T,>(action: () => Promise<T>): Promise<T> => {
      try {
        setLoading(true);
        setError(null);
        return await action();
      } catch (err) {
        const errorMessage =
          err instanceof Error ? err.message : "An error occurred";
        setError(errorMessage);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [],
  );

  const login = useCallback(
    async (email: string, password: string) => {
      await handleAuthAction(async () => {
        const { user } = await authAPI.login(email, password);
        setUser(user);
        window.location.href = "/dashboard";
        return user;
      });
    },
    [handleAuthAction, setUser],
  );

  const register = useCallback(
    async (email: string, password: string, name: string) => {
      await handleAuthAction(async () => {
        await authAPI.register(email, password, name);
        const { user } = await authAPI.login(email, password);
        setUser(user);
        window.location.href = "/dashboard";
        return user;
      });
    },
    [handleAuthAction, setUser],
  );

  const logout = useCallback(async () => {
    await handleAuthAction(async () => {
      await authAPI.logout();
      setUser(null);
      window.location.href = "/";
    });
  }, [handleAuthAction, setUser]);

  const resetPassword = useCallback(
    async (email: string) => {
      await handleAuthAction(() => authAPI.resetPassword(email));
    },
    [handleAuthAction],
  );

  const updateProfile = useCallback(
    async (data: Partial<User>): Promise<User> => {
      return handleAuthAction(async () => {
        const user = await authAPI.updateProfile(data);
        setUser(user);
        return user;
      });
    },
    [handleAuthAction, setUser],
  );

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const contextValue = {
    ...authState,
    user,
    submitting: loading,
    loading: authState.loading,
    error: error || authState.error,
    login,
    register,
    logout,
    resetPassword,
    updateProfile,
    refreshUser,
    setUser,
    clearError,
  };

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
}
