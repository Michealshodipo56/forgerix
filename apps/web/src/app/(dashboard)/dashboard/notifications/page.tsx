"use client";

import { motion } from "framer-motion";
import {
  Bell,
  CheckCheck,
  Globe,
  Mail,
  RefreshCw,
  Sparkles,
  Trash2,
  ShieldAlert,
} from "lucide-react";
import { useRouter } from "next/navigation";
import React, { useState } from "react";

import { ConfirmModal } from "@/components/feedback/ConfirmModal";
import {
  useNotifications,
  type NotificationItem,
} from "@/context/NotificationsContext";

import styles from "./page.module.css";

function typeIcon(type: NotificationItem["type"]) {
  if (type === "project") return Sparkles;
  if (type === "domain") return Globe;
  if (type === "mail") return Mail;
  return ShieldAlert;
}

export default function NotificationsPage() {
  const router = useRouter();
  const {
    notifications,
    unreadCount,
    markAsRead,
    markAllAsRead,
    clearAll,
    error,
    isLoading,
    refreshNotifications,
  } = useNotifications();
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  return (
    <div className={styles.container}>
      <motion.div
        className={styles.heroBanner}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className={styles.heroContent}>
          <h1 className={styles.heroTitle}>Notifications</h1>
          <p className={styles.heroSubtitle}>
            Project generation updates saved to your Forgerix account.
          </p>
        </div>

        <div className={styles.heroActions}>
          <button
            type="button"
            className={styles.secondaryBtn}
            onClick={() => void refreshNotifications()}
          >
            <RefreshCw size={14} /> Refresh
          </button>
          {unreadCount > 0 && (
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={() => void markAllAsRead()}
            >
              <CheckCheck size={14} />
              Mark all read
            </button>
          )}
          {notifications.length > 0 && (
            <button
              type="button"
              className={styles.dangerBtn}
              onClick={() => setConfirmClearOpen(true)}
            >
              <Trash2 size={14} />
              Clear all
            </button>
          )}
        </div>
      </motion.div>

      <motion.div
        className={styles.listCard}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.08 }}
      >
        <div className={styles.listHeader}>
          <div className={styles.listTitleRow}>
            <Bell size={16} />
            <h2>Inbox</h2>
          </div>
          <span className={styles.countPill}>
            {isLoading
              ? "Loading…"
              : error
                ? "Check connection"
                : unreadCount > 0
                  ? `${unreadCount} unread`
                  : "All caught up"}
          </span>
        </div>

        {error && (
          <p className={styles.emptyState} role="alert">
            {error}
          </p>
        )}
        {isLoading ? (
          <p className={styles.emptyState} role="status">
            Loading notifications…
          </p>
        ) : notifications.length === 0 && !error ? (
          <div className={styles.emptyState}>
            <Bell size={28} strokeWidth={1.5} />
            <p>No notifications yet</p>
            <span>
              Your blueprint results will show up here, including jobs that
              finish after you leave.
            </span>
          </div>
        ) : (
          <ul className={styles.list}>
            {notifications.map((item) => {
              const Icon = typeIcon(item.type);
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    className={`${styles.item} ${!item.read ? styles.itemUnread : ""}`}
                    onClick={() => {
                      if (!item.read) void markAsRead(item.id);
                      if (item.link?.startsWith("/dashboard/"))
                        router.push(item.link);
                    }}
                  >
                    <span className={styles.itemIcon}>
                      <Icon size={15} />
                    </span>
                    <span className={styles.itemBody}>
                      <span className={styles.itemTitle}>{item.title}</span>
                      <span className={styles.itemSub}>{item.sub}</span>
                    </span>
                    {item.createdAt && (
                      <time
                        className={styles.itemTime}
                        dateTime={item.createdAt}
                      >
                        {new Date(item.createdAt).toLocaleString([], {
                          dateStyle: "medium",
                          timeStyle: "short",
                        })}
                      </time>
                    )}
                    {!item.read && <span className={styles.unreadDot} />}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </motion.div>

      <ConfirmModal
        isOpen={confirmClearOpen}
        title="Clear all notifications?"
        description="This removes every notification from your inbox. You can’t undo this."
        confirmLabel="Clear all"
        cancelLabel="Cancel"
        variant="danger"
        onConfirm={() => void clearAll()}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
}
