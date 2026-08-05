"use client";

import {
  Menu,
  Bell,
  LogOut,
  Settings,
  User as UserIcon,
  Search,
  Download,
  Sparkles,
  ChevronRight,
  ShieldAlert,
} from "lucide-react";
import Link from "next/link";
import React, { useEffect, useRef, useState } from "react";

import { Avatar } from "@/components/foundation/Avatar";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

import styles from "./Navbar.module.css";

import { useNotifications } from "@/context/NotificationsContext";
import { useRouter } from "next/navigation";

interface NavbarProps {
  onMenuClick?: () => void;
  className?: string;
  onSearchChange?: (term: string) => void;
}

export function Navbar({ onMenuClick, className, onSearchChange }: NavbarProps) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const { notifications, unreadCount, hasUnread, isShaking, markAsRead, markAllAsRead, clearAll } = useNotifications();
  const [open, setOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [showNotifications, setShowNotifications] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const handleSearch = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchTerm(value);
    if (onSearchChange) onSearchChange(value);
  };

  const handleClearAll = () => {
    if (window.confirm("Are you sure you want to clear all notifications?")) {
      clearAll();
    }
  };

  return (
    <header className={cn(styles.navbar, className)}>
      <div className={styles.left}>
        {onMenuClick && (
          <button
            className={styles.mobileMenuBtn}
            onClick={onMenuClick}
            aria-label="Toggle Navigation"
          >
            <Menu size={18} />
          </button>
        )}

        <div className={styles.searchBox}>
          <Search size={14} className={styles.searchIcon} />
          <input
            type="text"
            placeholder="Search projects..."
            className={styles.searchInput}
            value={searchTerm}
            onChange={handleSearch}
          />
          <kbd className={styles.kbdHint}>⌘K</kbd>
        </div>

        <div className={styles.quickNav}>
          <span className={styles.quickTag}>
            PromptForge <ChevronRight size={12} className={styles.tagChevron} />
          </span>
          <span className={cn(styles.quickTag, styles.quickTagActive)}>
            AI Architect Engine
          </span>
        </div>
      </div>

      <div className={styles.right}>
        <button
          type="button"
          className={styles.exportBtn}
          onClick={() => alert("Exporting active architecture blueprints...")}
        >
          <Download size={13} />
          <span>Export</span>
        </button>

        <div className={styles.notifWrapper} ref={notifRef}>
          <button
            type="button"
            className={cn(styles.iconBtn, isShaking && styles.shakingBell)}
            onClick={() => setShowNotifications((v) => !v)}
            aria-label="Notifications"
          >
            <Bell size={17} />
            {hasUnread && <span className={styles.notifDot} />}
          </button>

          {showNotifications && (
            <div className={styles.notifDropdown}>
              <div className={styles.notifHeader}>
                <span>Notifications</span>
                {hasUnread ? (
                  <span className={styles.notifCount}>{unreadCount} new</span>
                ) : (
                  <span className={styles.notifCount} style={{ background: "rgba(10,10,10,0.06)", color: "#64748b" }}>
                    All read
                  </span>
                )}
              </div>
              <div className={styles.notifList}>
                {notifications.length === 0 ? (
                  <p style={{ fontSize: "12px", color: "#64748b", textAlign: "center", padding: "12px 0" }}>
                    No notifications
                  </p>
                ) : (
                  notifications.map((item) => (
                    <div
                      key={item.id}
                      className={cn(
                        styles.notifItem,
                        !item.read && styles.notifItemUnread
                      )}
                      style={{ cursor: item.link ? "pointer" : "default" }}
                      onClick={() => {
                        markAsRead(item.id);
                        if (item.link) {
                          setShowNotifications(false);
                          router.push(item.link);
                        }
                      }}
                    >
                      {item.type === "project" ? (
                        <Sparkles size={14} className={styles.notifIconSparkle} />
                      ) : (
                        <ShieldAlert size={14} className={styles.notifIconShield} />
                      )}
                      <div style={{ flex: 1 }}>
                        <p className={styles.notifTitle}>{item.title}</p>
                        <p className={styles.notifSub}>{item.sub}</p>
                      </div>
                      <span className={styles.notifTime}>{item.timestamp}</span>
                    </div>
                  ))
                )}
              </div>

              {notifications.length > 0 && (
                <div className={styles.notifFooter}>
                  <button
                    type="button"
                    className={styles.markAllBtn}
                    onClick={markAllAsRead}
                  >
                    Mark all as read
                  </button>
                  <button
                    type="button"
                    className={styles.clearAllBtn}
                    onClick={handleClearAll}
                  >
                    Clear all
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        <div className={styles.userMenu} ref={menuRef}>
          <button
            type="button"
            className={styles.userTrigger}
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-haspopup="menu"
          >
            {user ? (
              <Avatar name={user.name || "User"} src={user.avatarUrl || user.image} size="sm" />
            ) : (
              <div className={styles.avatarPlaceholder}>
                <UserIcon size={16} />
              </div>
            )}
          </button>

          {open && (
            <div className={styles.dropdown} role="menu">
              <div className={styles.dropdownHeader}>
                <span className={styles.dropdownName}>{user?.name || "Architect User"}</span>
                <span className={styles.dropdownEmail}>
                  {user?.email || "architect@promptforge.ai"}
                </span>
              </div>
              <Link
                href="/profile"
                className={styles.dropdownItem}
                onClick={() => setOpen(false)}
              >
                <UserIcon size={15} />
                Profile & API Keys
              </Link>
              <Link
                href="/settings"
                className={styles.dropdownItem}
                onClick={() => setOpen(false)}
              >
                <Settings size={15} />
                Preferences
              </Link>
              <button
                type="button"
                className={cn(styles.dropdownItem, styles.logoutItem)}
                onClick={() => {
                  setOpen(false);
                  void logout();
                }}
              >
                <LogOut size={15} />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
