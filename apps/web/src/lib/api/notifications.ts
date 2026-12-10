import { apiCall } from "./client";

export interface NotificationItem {
  id: string;
  title: string;
  sub: string | null;
  type: "project" | "domain" | "system" | "mail";
  link: string | null;
  read: boolean;
  createdAt: string | null;
}

export interface NotificationInbox {
  items: NotificationItem[];
  unreadCount: number;
}

export const notificationsApi = {
  list: (signal: AbortSignal) =>
    apiCall<{ success: true; data: NotificationInbox }>("/notifications", {
      signal,
    }),
  markAsRead: (id: string, signal: AbortSignal) =>
    apiCall<{ success: true }>(
      `/notifications/${encodeURIComponent(id)}/read`,
      {
        method: "PATCH",
        signal,
      },
    ),
  markAllAsRead: (signal: AbortSignal) =>
    apiCall<{ success: true }>("/notifications/read-all", {
      method: "PATCH",
      signal,
    }),
  clear: (signal: AbortSignal) =>
    apiCall<{ success: true }>("/notifications", { method: "DELETE", signal }),
};
