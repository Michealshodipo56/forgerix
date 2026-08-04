"use client";

import React from "react";
import { NotificationsProvider } from "@/context/NotificationsContext";
import { ProjectsProvider } from "@/context/ProjectsContext";

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <NotificationsProvider>
      <ProjectsProvider>{children}</ProjectsProvider>
    </NotificationsProvider>
  );
}
