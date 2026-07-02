"use client";

import React, { useState, useCallback } from "react";

import { AuthContext, useAuthState, authAPI, type User } from "@/lib/auth";

interface AuthProviderProps {
  children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const authState = useAuthState();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleAuthAction = useCallback(async (action: () => Promise<unknown>) => {
    try {
      setLoading(true);
      setError(null);
      return await action();
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : "An error occurred";
      setError(errorMessage);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    await handleAuthAction(async () => {
      const { user } = await authAPI.login(email, password);
      // Trigger a page refresh to reload the auth state
      window.location.href = "/dashboard";
      return user;
    });
  }, [handleAuthAction]);

  const register = useCallback(async (email: string, password: string, name: string) => {
    await handleAuthAction(async () => {
      const { user } = await authAPI.register(email, password, name);
      // Trigger a page refresh to reload the auth state
      window.location.href = "/dashboard";
      return user;
    });
  }, [handleAuthAction]);

  const logout = useCallback(async () => {
    await handleAuthAction(async () => {
      await authAPI.logout();
      window.location.href = "/";
    });
  }, [handleAuthAction]);

  const resetPassword = useCallback(async (email: string) => {
    await handleAuthAction(() => authAPI.resetPassword(email));
  }, [handleAuthAction]);

  const updateProfile = useCallback(async (data: Partial<User>): Promise<void> => {
    await handleAuthAction(() => authAPI.updateProfile(data));
  }, [handleAuthAction]);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const contextValue = {
    ...authState,
    loading: authState.loading || loading,
    error: error || authState.error,
    login,
    register,
    logout,
    resetPassword,
    updateProfile,
    clearError,
  };

  return (
    <AuthContext.Provider value={contextValue}>
      {children}
    </AuthContext.Provider>
  );
}