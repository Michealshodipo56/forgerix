"use client";

import { authClient } from "./auth/client";
import { apiCall, setAuthToken, clearAuthToken } from "./api/client";
import { createContext, useContext } from "react";

export { authClient };

export type User = {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string | null;
  image?: string | null;
  role?: string | null;
  emailVerified?: boolean | null;
  authProvider?: string;
  createdAt?: string | Date | null;
  updatedAt?: string | Date | null;
  lastLoginAt?: string | Date | null;
};

export type Session = {
  user: User;
};

export const authAPI = {
  getCurrentUser: async (): Promise<User | null> => {
    try {
      const result = await apiCall<{ user: User }>("/auth/me");
      return result.user;
    } catch {
      return null;
    }
  },
};

export interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  submitting: boolean;
  error: string | null;
  clearError: () => void;
  setUser: (user: User | null) => void;
  login: (email: string, password: string) => Promise<void>;
  register: (email: string, password: string, name: string) => Promise<void>;
  logout: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  refreshUser: () => Promise<User | null>;
  updateProfile: (data: Partial<User>) => Promise<User>;
}

export const AuthContext = createContext<AuthContextType>({
  user: null,
  session: null,
  loading: false,
  submitting: false,
  error: null,
  clearError: () => {},
  setUser: () => {},
  login: async () => {},
  register: async () => {},
  logout: async () => {},
  resetPassword: async () => {},
  refreshUser: async () => null,
  updateProfile: async () => ({ id: "", email: "", name: "" }),
});

export function useAuth() {
  return useContext(AuthContext);
}
