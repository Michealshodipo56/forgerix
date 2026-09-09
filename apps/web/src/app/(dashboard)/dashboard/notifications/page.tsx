"use client";

import { motion } from "framer-motion";
import {
  Bell,
  CheckCheck,
  Globe,
  Mail,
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
            Project updates, domain alerts, and system messages in one place.
          </p>
        </div>

        <div className={styles.heroActions}>
          {unreadCount > 0 && (
            <button
              type="button"
              className={styles.secondaryBtn}
              onClick={markAllAsRead}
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
            {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
          </span>
        </div>

        {notifications.length === 0 ? (
          <div className={styles.emptyState}>
            <Bell size={28} strokeWidth={1.5} />
            <p>No notifications yet</p>
            <span>Activity from projects and domains will show up here.</span>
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
                      markAsRead(item.id);
                      if (item.link) router.push(item.link);
                    }}
                  >
                    <span className={styles.itemIcon}>
                      <Icon size={15} />
                    </span>
                    <span className={styles.itemBody}>
                      <span className={styles.itemTitle}>{item.title}</span>
                      <span className={styles.itemSub}>{item.sub}</span>
                    </span>
                    <span className={styles.itemTime}>{item.timestamp}</span>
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
        onConfirm={clearAll}
        onCancel={() => setConfirmClearOpen(false)}
      />
    </div>
  );
}
