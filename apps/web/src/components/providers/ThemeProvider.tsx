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

  const setTheme = async (theme: UserSettings["theme"]) => {
    await updateSettings({ theme });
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

  // Listen for system theme changes when using system theme
  useEffect(() => {
    if (settings.theme === "system" && typeof window !== "undefined") {
      const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
      
      const handleChange = () => {
        // Force a re-render by updating a dummy state or triggering theme application
        const isDark = mediaQuery.matches;
        document.documentElement.classList.toggle("dark", isDark);
      };

      handleChange(); // Apply initially
      mediaQuery.addEventListener("change", handleChange);
      
      return () => {
        mediaQuery.removeEventListener("change", handleChange);
      };
    }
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