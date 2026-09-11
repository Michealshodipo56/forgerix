"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

export interface NotificationItem {
  id: string;
  title: string;
  sub: string;
  timestamp: string;
  read: boolean;
  link?: string;
  type: "project" | "domain" | "system" | "mail";
}

interface NotificationsContextType {
  notifications: NotificationItem[];
  unreadCount: number;
  hasUnread: boolean;
  isShaking: boolean;
  addNotification: (item: Omit<NotificationItem, "id" | "timestamp" | "read">) => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  clearAll: () => void;
}

const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: "welcome-1",
    title: "Welcome to PromptForge",
    sub: "Initialize your first AI project blueprint to get started",
    timestamp: "Just now",
    read: false,
    link: "/dashboard/projects/new",
    type: "system",
  },
  {
    id: "welcome-2",
    title: "Connect your AI provider",
    sub: "Add your own API key to power generation, prompts, and domain brainstorming",
    timestamp: "5m ago",
    read: false,
    link: "/dashboard/agents",
    type: "system",
  },
];

const STORAGE_KEY = "promptforge_notifications";

const NotificationsContext = createContext<NotificationsContextType | undefined>(undefined);

export function NotificationsProvider({ children }: { children: React.ReactNode }) {
  const [notifications, setNotifications] = useState<NotificationItem[]>([]);
  const [isShaking, setIsShaking] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  // Load from localStorage
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setNotifications(JSON.parse(saved));
      } else {
        setNotifications(INITIAL_NOTIFICATIONS);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(INITIAL_NOTIFICATIONS));
      }
    } catch {
      setNotifications(INITIAL_NOTIFICATIONS);
    }
    setIsLoaded(true);
  }, []);

  // Save to localStorage
  const saveNotifications = (items: NotificationItem[]) => {
    setNotifications(items);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (e) {
      console.error("Failed to save notifications to localStorage", e);
    }
  };

  const triggerShake = useCallback(() => {
    setIsShaking(true);
    setTimeout(() => {
      setIsShaking(false);
    }, 1200);
  }, []);

  const addNotification = useCallback(
    (item: Omit<NotificationItem, "id" | "timestamp" | "read">) => {
      const newNotif: NotificationItem = {
        ...item,
        id: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 4)}`,
        timestamp: "Just now",
        read: false,
      };

      setNotifications((prev) => {
        const updated = [newNotif, ...prev];
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        } catch (e) {
          console.error("Failed to update notifications in storage", e);
        }
        return updated;
      });

      triggerShake();
    },
    [triggerShake]
  );

  const markAsRead = useCallback((id: string) => {
    setNotifications((prev) => {
      const updated = prev.map((n) => (n.id === id ? { ...n, read: true } : n));
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch (e) {
        console.error("Failed to update notification in storage", e);
      }
      return updated;
    });
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications((prev) => {
      const updated = prev.map((n) => ({ ...n, read: true }));
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch (e) {
        console.error("Failed to mark all as read", e);
      }
      return updated;
    });
  }, []);

  const clearAll = useCallback(() => {
    saveNotifications([]);
  }, []);

  const unreadCount = isLoaded ? notifications.filter((n) => !n.read).length : 0;
  const hasUnread = unreadCount > 0;

  return (
    <NotificationsContext.Provider
      value={{
        notifications,
        unreadCount,
        hasUnread,
        isShaking,
        addNotification,
        markAsRead,
        markAllAsRead,
        clearAll,
      }}
    >
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (!context) {
    throw new Error("useNotifications must be used within a NotificationsProvider");
  }
  return context;
}
