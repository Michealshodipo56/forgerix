"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { settingsApi, type UserSettings } from "@/lib/api/settings";
import { useAuth } from "@/lib/auth";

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

function readDeviceTheme(): UserSettings["theme"] {
  try {
    const value = localStorage.getItem("theme");
    return value === "light" || value === "dark" ? value : "system";
  } catch {
    return "system";
  }
}

export function useSettings() {
  const { user, loading: authLoading } = useAuth();
  const accountId = authLoading ? null : (user?.id ?? null);
  const [record, setRecord] = useState<{
    accountId: string;
    settings: UserSettings;
  } | null>(null);
  const [deviceTheme, setDeviceTheme] =
    useState<UserSettings["theme"]>("system");
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const accountRequest = useRef<AbortController | null>(null);
  const settings = useMemo(
    () =>
      record && record.accountId === accountId
        ? record.settings
        : { ...DEFAULT_SETTINGS, theme: deviceTheme },
    [record, accountId, deviceTheme],
  );

  const loadSettings = useCallback(async () => {
    const controller = accountRequest.current;
    if (!accountId || !controller) return;
    setIsLoading(true);
    setError(null);
    try {
      const response = await settingsApi.getUserSettings(controller.signal);
      if (!controller.signal.aborted && response.success) {
        setRecord({ accountId, settings: response.data });
      }
    } catch {
      if (!controller.signal.aborted) setError("Failed to load settings");
    } finally {
      if (!controller.signal.aborted) setIsLoading(false);
    }
  }, [accountId]);

  useEffect(() => setDeviceTheme(readDeviceTheme()), []);

  useEffect(() => {
    if (!accountId) {
      setRecord(null);
      setIsLoading(false);
      setError(null);
      return;
    }
    const controller = new AbortController();
    accountRequest.current = controller;
    void loadSettings();
    return () => {
      controller.abort();
      accountRequest.current = null;
    };
  }, [accountId, loadSettings]);

  const updateSettings = useCallback(
    async (updates: Partial<UserSettings>) => {
      if (updates.theme) {
        setDeviceTheme(updates.theme);
        try {
          localStorage.setItem("theme", updates.theme);
        } catch {
          /* Device storage is optional. */
        }
      }
      const controller = accountRequest.current;
      if (!accountId || !controller) return Boolean(updates.theme);
      const optimistic = { ...settings, ...updates };
      setRecord({ accountId, settings: optimistic });
      setError(null);
      try {
        const response = await settingsApi.updateUserSettings(
          updates,
          controller.signal,
        );
        if (!controller.signal.aborted && response.success)
          setRecord({ accountId, settings: response.data });
        return response.success;
      } catch {
        if (!controller.signal.aborted)
          setError("Failed to save account settings");
        return false;
      }
    },
    [accountId, settings],
  );

  const resetSettings = useCallback(async () => {
    const controller = accountRequest.current;
    if (!accountId || !controller) return false;
    setError(null);
    try {
      await settingsApi.resetUserSettings(controller.signal);
      if (!controller.signal.aborted)
        setRecord({ accountId, settings: DEFAULT_SETTINGS });
      return true;
    } catch {
      if (!controller.signal.aborted) setError("Failed to reset settings");
      return false;
    }
  }, [accountId]);

  useEffect(() => {
    if (settings.theme === "system")
      document.documentElement.removeAttribute("data-theme");
    else document.documentElement.setAttribute("data-theme", settings.theme);
  }, [settings.theme]);

  return {
    settings,
    isLoading: authLoading || isLoading,
    error,
    updateSettings,
    resetSettings,
    reloadSettings: loadSettings,
  };
}
