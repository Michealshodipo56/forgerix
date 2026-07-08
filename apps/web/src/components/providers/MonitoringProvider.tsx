"use client";

import { useEffect, ReactNode } from "react";

import { initMonitoring } from "@/lib/monitoring";

interface MonitoringProviderProps {
  children: ReactNode;
}

export function MonitoringProvider({ children }: MonitoringProviderProps) {
  useEffect(() => {
    initMonitoring();
  }, []);

  return <>{children}</>;
}
