export { authClient } from "./auth/client";
export type { Session } from "./auth/client";

export type User = {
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
};

import { apiCall, setAuthToken, clearAuthToken } from "./api/client";

async function ensureAccessToken(): Promise<string | null> {
  try {
    const { authClient } = await import("./auth/client");
    const result = await authClient.getAccessToken();
    if (result?.data?.token) {
      setAuthToken(result.data.token);
      return result.data.token;
    }
  } catch {
    // Token retrieval failed silently; fall back to local storage
  }
  return null;
}

export function useAuth() {
  const { data, isPending, error } = authClient.useSession();

  return {
    user: data?.user ?? null,
    session: data?.session ?? null,
    loading: isPending,
    error: error ? (error as Error).message : null,
    login: async (email: string, password: string) => {
      const { error: signInError } = await authClient.signIn.email({
        email,
        password,
      });
      if (signInError) throw new Error(signInError.message);
      await ensureAccessToken();
    },
    register: async (email: string, password: string, name: string) => {
      const { error: signUpError } = await authClient.signUp.email({
        email,
        password,
        name,
      });
      if (signUpError) throw new Error(signUpError.message);
      await ensureAccessToken();
    },
    logout: async () => {
      await authClient.signOut();
      clearAuthToken();
    },
    resetPassword: async (email: string) => {
      const { error } = await authClient.forgetPassword({ email });
      if (error) throw new Error(error.message);
    },
    refreshUser: async (): Promise<User | null> => {
      await ensureAccessToken();
      try {
        const result = await apiCall<{ user: User }>("/auth/me");
        return result.user;
      } catch {
        return null;
      }
    },
    updateProfile: async (data: Partial<User>): Promise<User> => {
      const result = await apiCall<{ user: User }>("/auth/profile", {
        method: "PATCH",
        body: JSON.stringify(data),
      });
      return result.user;
    },
    submitting: false,
    setUser: () => {},
    clearError: () => {},
  };
}
