"use client";

import React from "react";
import { NotificationsProvider } from "@/context/NotificationsContext";
import { ProjectsProvider } from "@/context/ProjectsContext";
import { UsageProvider } from "@/context/UsageContext";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <NotificationsProvider>
      <UsageProvider>
        <ProjectsProvider>{children}</ProjectsProvider>
      </UsageProvider>
    </NotificationsProvider>
  );
}
