"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  notificationsApi,
  type NotificationInbox,
  type NotificationItem,
} from "@/lib/api/notifications";
import { useAuth } from "@/lib/auth";

export type { NotificationItem };

interface NotificationsContextType {
  notifications: NotificationItem[];
  unreadCount: number;
  hasUnread: boolean;
  isShaking: boolean;
  isLoading: boolean;
  error: string | null;
  refreshNotifications: () => Promise<void>;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  clearAll: () => Promise<void>;
}

const emptyInbox: NotificationInbox = { items: [], unreadCount: 0 };
const NotificationsContext = createContext<
  NotificationsContextType | undefined
>(undefined);

export function NotificationsProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const { user } = useAuth();
  const accountId = user?.id ?? null;
  // Remount subscribers on identity changes so a previous account's state or
  // pending generation callback cannot appear in the new account.
  return (
    <AccountNotifications
      key={accountId ?? "anonymous"}
      signedIn={Boolean(accountId)}
    >
      {children}
    </AccountNotifications>
  );
}

function AccountNotifications({
  children,
  signedIn,
}: {
  children: React.ReactNode;
  signedIn: boolean;
}) {
  const [inbox, setInbox] = useState(emptyInbox);
  const [isLoading, setIsLoading] = useState(signedIn);
  const [error, setError] = useState<string | null>(null);
  const [isShaking, setIsShaking] = useState(false);
  const accountRequest = useRef<AbortController | null>(null);
  const fetchVersion = useRef(0);
  const previousUnread = useRef<number | null>(null);
  const shakeTimer = useRef<number>();

  const refreshNotifications = useCallback(async () => {
    const controller = accountRequest.current;
    if (!controller) return;
    const version = ++fetchVersion.current;
    try {
      const { data } = await notificationsApi.list(controller.signal);
      if (controller.signal.aborted || version !== fetchVersion.current) return;
      if (
        previousUnread.current !== null &&
        data.unreadCount > previousUnread.current
      ) {
        setIsShaking(true);
        window.clearTimeout(shakeTimer.current);
        shakeTimer.current = window.setTimeout(() => setIsShaking(false), 1200);
      }
      previousUnread.current = data.unreadCount;
      setInbox(data);
      setError(null);
    } catch {
      if (!controller.signal.aborted && version === fetchVersion.current) {
        setError("Could not load notifications. Try refreshing.");
      }
    } finally {
      if (!controller.signal.aborted && version === fetchVersion.current)
        setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    // Never read the old device-wide inbox: its entries have no owner marker.
    try {
      localStorage.removeItem("promptforge_notifications");
    } catch {
      /* Storage may be disabled. */
    }
    if (!signedIn) return;
    const controller = new AbortController();
    accountRequest.current = controller;

    const checkVisibleInbox = () => {
      if (!document.hidden) void refreshNotifications();
    };
    checkVisibleInbox();
    const interval = window.setInterval(checkVisibleInbox, 30_000);
    document.addEventListener("visibilitychange", checkVisibleInbox);

    return () => {
      controller.abort();
      accountRequest.current = null;
      window.clearInterval(interval);
      window.clearTimeout(shakeTimer.current);
      document.removeEventListener("visibilitychange", checkVisibleInbox);
    };
  }, [signedIn, refreshNotifications]);

  const changeInbox = useCallback(
    async (operation: (signal: AbortSignal) => Promise<unknown>) => {
      const controller = accountRequest.current;
      if (!controller) return;
      try {
        await operation(controller.signal);
        if (!controller.signal.aborted) await refreshNotifications();
      } catch {
        if (!controller.signal.aborted)
          setError("Could not update notifications. Please try again.");
      }
    },
    [refreshNotifications],
  );

  return (
    <NotificationsContext.Provider
      value={{
        notifications: inbox.items,
        unreadCount: inbox.unreadCount,
        hasUnread: inbox.unreadCount > 0,
        isShaking,
        isLoading,
        error,
        refreshNotifications,
        markAsRead: (id) =>
          changeInbox((signal) => notificationsApi.markAsRead(id, signal)),
        markAllAsRead: () => changeInbox(notificationsApi.markAllAsRead),
        clearAll: () => changeInbox(notificationsApi.clear),
      }}
    >
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications() {
  const context = useContext(NotificationsContext);
  if (!context)
    throw new Error(
      "useNotifications must be used within a NotificationsProvider",
    );
  return context;
}
