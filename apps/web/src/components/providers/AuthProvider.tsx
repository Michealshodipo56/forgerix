"use client";

import { useEffect } from "react";

import { useAuth } from "@/lib/auth";
import { setMonitoringUser } from "@/lib/monitoring";

interface AuthProviderProps {
  children: React.ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const { user } = useAuth();

  useEffect(() => {
    if (user) {
      setMonitoringUser({ id: user.id, email: user.email });
    } else {
      setMonitoringUser(null);
    }
  }, [user]);

  return <>{children}</>;
}
