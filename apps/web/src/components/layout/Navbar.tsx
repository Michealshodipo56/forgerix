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

interface NavbarProps {
  onMenuClick?: () => void;
  className?: string;
  onSearchChange?: (term: string) => void;
}

export function Navbar({ onMenuClick, className, onSearchChange }: NavbarProps) {
  const { user, logout } = useAuth();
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
            Project Alpha <ChevronRight size={12} className={styles.tagChevron} />
          </span>
          <span className={styles.quickTag}>
            PRD Phase <ChevronRight size={12} className={styles.tagChevron} />
          </span>
          <span className={cn(styles.quickTag, styles.quickTagActive)}>
            Architect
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
            className={styles.iconBtn}
            onClick={() => setShowNotifications((v) => !v)}
            aria-label="Notifications"
          >
            <Bell size={17} />
            <span className={styles.notifDot} />
          </button>

          {showNotifications && (
            <div className={styles.notifDropdown}>
              <div className={styles.notifHeader}>
                <span>Notifications</span>
                <span className={styles.notifCount}>2 new</span>
              </div>
              <div className={styles.notifList}>
                <div className={styles.notifItem}>
                  <Sparkles size={14} className={styles.notifIconSparkle} />
                  <div>
                    <p className={styles.notifTitle}>Blueprint Synthesized</p>
                    <p className={styles.notifSub}>Project Alpha PRD ready</p>
                  </div>
                  <span className={styles.notifTime}>2m</span>
                </div>
                <div className={styles.notifItem}>
                  <ShieldAlert size={14} className={styles.notifIconShield} />
                  <div>
                    <p className={styles.notifTitle}>AI Model Updated</p>
                    <p className={styles.notifSub}>Claude 3.5 Sonnet connected</p>
                  </div>
                  <span className={styles.notifTime}>1h</span>
                </div>
              </div>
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
