"use client";

import { useState, useEffect, useCallback } from "react";

import { settingsApi, type UserSettings } from "@/lib/api/settings";

const DEFAULT_SETTINGS: UserSettings = {
  theme: "system",
  language: "en",
  timezone: "UTC",
  dateFormat: "MM/dd/yyyy",
  timeFormat: "12h",
  notifications: {
    email: true,
    push: true,
    generationComplete: true,
    weeklyReport: false,
    newFeatures: true,
    marketing: false,
  },
  privacy: {
    profilePublic: false,
    shareUsageData: true,
    allowAnalytics: true,
  },
  preferences: {
    autoSave: true,
    defaultProjectVisibility: "private",
    compactMode: false,
    showTutorials: true,
  },
};

export function useSettings() {
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSettings = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await settingsApi.getUserSettings();
      if (response.success) {
        setSettings(response.data);
        
        // Apply theme immediately
        if (typeof window !== 'undefined') {
          applyTheme(response.data.theme);
        }
      }
    } catch (err) {
      console.error("Failed to load settings:", err);
      setError(err instanceof Error ? err.message : "Failed to load settings");
      
      // Fallback to localStorage (client-side only)
      if (typeof window !== 'undefined') {
        const savedSettings = localStorage.getItem("user-preferences");
        if (savedSettings) {
          try {
            const parsed = JSON.parse(savedSettings);
            const mergedSettings = { ...DEFAULT_SETTINGS, ...parsed };
            setSettings(mergedSettings);
            applyTheme(mergedSettings.theme);
          } catch (parseError) {
            console.error("Failed to parse localStorage settings:", parseError);
          }
        }
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  const updateSettings = useCallback(async (updates: Partial<UserSettings>) => {
    try {
      setError(null);
      
      const newSettings = { ...settings, ...updates };
      
      // Optimistically update UI
      setSettings(newSettings);
      
      // Apply theme change immediately (client-side only)
      if (updates.theme && typeof window !== 'undefined') {
        applyTheme(updates.theme);
      }

      // Save to API
      const response = await settingsApi.updateUserSettings(updates);
      if (response.success) {
        setSettings(response.data);
      }
      
      return true;
    } catch (err) {
      console.error("Failed to update settings:", err);
      setError(err instanceof Error ? err.message : "Failed to update settings");
      
      // Fallback to localStorage (client-side only)
      if (typeof window !== 'undefined') {
        try {
          const fallbackSettings = { ...settings, ...updates };
          localStorage.setItem("user-preferences", JSON.stringify(fallbackSettings));
          setSettings(fallbackSettings);
          
          if (updates.theme) {
            applyTheme(updates.theme);
          }
          
          return true;
        } catch (fallbackError) {
          console.error("Failed to save to localStorage:", fallbackError);
          return false;
        }
      }
      
      return false;
    }
  }, [settings]);

  const resetSettings = useCallback(async () => {
    try {
      setError(null);
      
      await settingsApi.resetUserSettings();
      setSettings(DEFAULT_SETTINGS);
      applyTheme(DEFAULT_SETTINGS.theme);
      
      return true;
    } catch (err) {
      console.error("Failed to reset settings:", err);
      setError(err instanceof Error ? err.message : "Failed to reset settings");
      return false;
    }
  }, []);

  const applyTheme = (theme: UserSettings["theme"]) => {
    if (typeof window === 'undefined') return;
    
    if (theme === "system") {
      document.documentElement.removeAttribute("data-theme");
    } else {
      document.documentElement.setAttribute("data-theme", theme);
    }
  };

  // Load settings on mount
  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  // Apply theme on settings change
  useEffect(() => {
    applyTheme(settings.theme);
  }, [settings.theme]);

  return {
    settings,
    isLoading,
    error,
    updateSettings,
    resetSettings,
    reloadSettings: loadSettings,
  };
}