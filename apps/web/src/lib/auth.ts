import { createContext, useContext, useEffect, useState } from "react";

import { apiCall, getAuthToken, setAuthToken, clearAuthToken } from "@/lib/api/client";

export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
  role?: string | null;
  emailVerified?: boolean | null;
  authProvider?: string;
  createdAt?: string | null;
  updatedAt?: string | null;
  lastLoginAt?: string | null;
}

export interface AuthState {
  user: User | null;
  loading: boolean;
  error: string | null;
}

export interface AuthContextType extends AuthState {
  /** True while a login/register/logout action is in flight. */
  submitting: boolean;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<User>;
  refreshUser: () => Promise<User | null>;
  setUser: (user: User | null) => void;
  clearError: () => void;
}

export const AuthContext = createContext<AuthContextType | null>(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
};

class AuthAPI {
  private async request<T = unknown>(
    endpoint: string,
    options: RequestInit = {},
  ): Promise<T> {
    return apiCall<T>(endpoint, options);
  }

  async login(
    email: string,
    password: string,
  ): Promise<{ user: User; accessToken: string }> {
    const result = await this.request<{ user: User; accessToken: string }>(
      "/auth/login",
      {
        method: "POST",
        body: JSON.stringify({ email, password }),
      },
    );

    setAuthToken(result.accessToken);
    return result;
  }

  async register(
    email: string,
    password: string,
    name: string,
  ): Promise<{ user: User }> {
    return this.request<{ user: User }>("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password, name }),
    });
  }

  async logout(): Promise<void> {
    try {
      await this.request<void>("/auth/logout", { method: "POST" });
    } finally {
      clearAuthToken();
    }
  }

  async getCurrentUser(): Promise<User> {
    const result = await this.request<{ user: User }>("/auth/me");
    return result.user;
  }

  async resetPassword(email: string): Promise<void> {
    await this.request<void>("/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  }

  async updateProfile(data: Partial<User>): Promise<User> {
    const result = await this.request<{ user: User }>("/auth/profile", {
      method: "PATCH",
      body: JSON.stringify(data),
    });
    return result.user;
  }
}

export const authAPI = new AuthAPI();

export function useAuthState(): AuthState & {
  setUser: (user: User | null) => void;
  refreshUser: () => Promise<User | null>;
} {
  const [state, setState] = useState<AuthState>({
    user: null,
    loading: true,
    error: null,
  });

  const refreshUser = async (): Promise<User | null> => {
    const token = getAuthToken();
    if (!token) {
      setState({ user: null, loading: false, error: null });
      return null;
    }

    try {
      const user = await authAPI.getCurrentUser();
      setState({ user, loading: false, error: null });
      return user;
    } catch {
      clearAuthToken();
      setState({ user: null, loading: false, error: null });
      return null;
    }
  };

  useEffect(() => {
    void refreshUser();
  }, []);

  return {
    ...state,
    setUser: (user) => setState((prev) => ({ ...prev, user })),
    refreshUser,
  };
}

export { getAuthToken, setAuthToken, clearAuthToken };
