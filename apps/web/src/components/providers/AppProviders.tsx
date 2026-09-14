"use client";

import React from "react";
import { NotificationsProvider } from "@/context/NotificationsContext";
import { GenerationProvider } from "@/context/GenerationContext";
import { ProjectsProvider } from "@/context/ProjectsContext";
import { UsageProvider } from "@/context/UsageContext";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <NotificationsProvider>
      <UsageProvider>
        <ProjectsProvider>
          <GenerationProvider>{children}</GenerationProvider>
        </ProjectsProvider>
      </UsageProvider>
    </NotificationsProvider>
  );
}
