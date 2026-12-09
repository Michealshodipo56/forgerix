"use client";

import React, { createContext, useContext, useEffect } from "react";

import { useSettings } from "@/hooks/useSettings";
import type { UserSettings } from "@/lib/api/settings";

interface ThemeContextValue {
  theme: UserSettings["theme"];
  setTheme: (theme: UserSettings["theme"]) => void;
  resolvedTheme: "light" | "dark";
}

const ThemeContext = createContext<ThemeContextValue | undefined>(undefined);

// Script to prevent theme flash on initial load
export const THEME_INIT_SCRIPT = `
  (function() {
    try {
      const theme = localStorage.getItem('theme') || 'system';
      const isDark = theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
      document.documentElement.classList.toggle('dark', isDark);
    } catch (e) {}
  })()
`;

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}

interface ThemeProviderProps {
  children: React.ReactNode;
}

export function ThemeProvider({ children }: ThemeProviderProps) {
  const { settings, updateSettings } = useSettings();

  const setTheme = (theme: UserSettings["theme"]) => {
    void updateSettings({ theme });
  };

  const getResolvedTheme = (): "light" | "dark" => {
    if (settings.theme === "system") {
      if (typeof window !== "undefined") {
        return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      }
      return "light";
    }
    return settings.theme === "dark" ? "dark" : "light";
  };

  const resolvedTheme = getResolvedTheme();

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = settings.theme === "dark" || (settings.theme === "system" && mediaQuery.matches);
      document.documentElement.classList.toggle("dark", dark);
    };
    apply();
    if (settings.theme !== "system") return;
    mediaQuery.addEventListener("change", apply);
    return () => mediaQuery.removeEventListener("change", apply);
  }, [settings.theme]);

  const contextValue: ThemeContextValue = {
    theme: settings.theme,
    setTheme,
    resolvedTheme,
  };

  return (
    <ThemeContext.Provider value={contextValue}>
      {children}
    </ThemeContext.Provider>
  );
}