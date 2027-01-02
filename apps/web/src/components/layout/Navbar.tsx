"use client";

import {
  Menu,
  Bell,
  LogOut,
  Settings,
  KeyRound,
  User as UserIcon,
  Search,
  Download,
  ChevronRight,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React, { useEffect, useRef, useState } from "react";

import { ProjectZipDialog } from "@/components/export/ProjectZipDialog";
import { useToast } from "@/components/feedback/Toast";
import { Avatar } from "@/components/foundation/Avatar";
import { useNotifications } from "@/context/NotificationsContext";
import { useAuth } from "@/lib/auth";
import { downloadMarkdownZip, projectIdFromDownloadPath } from "@/lib/markdownZip";
import { projectsAPI } from "@/lib/projects";
import { cn } from "@/lib/utils";

import styles from "./Navbar.module.css";

interface NavbarProps {
  onMenuClick?: () => void;
  className?: string;
  onSearchChange?: (term: string) => void;
}

export function Navbar({ onMenuClick, className, onSearchChange }: NavbarProps) {
  const { user, logout } = useAuth();
  const { hasUnread, isShaking } = useNotifications();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const pathname = usePathname();
  const currentProjectId = projectIdFromDownloadPath(pathname ?? "");
  const exportTrigger = useRef<HTMLButtonElement>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false);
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

  const handleDownload = async () => {
    if (downloading) return;
    if (!currentProjectId) {
      setExportOpen(true);
      return;
    }
    setDownloading(true);
    try {
      const [project, documents] = await Promise.all([
        projectsAPI.getProject(currentProjectId),
        projectsAPI.getProjectDocuments(currentProjectId, { skipCache: true }),
      ]);
      const ready = documents.filter(({ isActive, content }) => isActive !== false && content.trim());
      await downloadMarkdownZip(project.name, ready);
    } catch (error) {
      toast({
        title: "Could not download project",
        description: error instanceof Error ? error.message : "Please try again.",
      });
    } finally {
      setDownloading(false);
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
          ref={exportTrigger}
          aria-label="Download project documents as a ZIP"
          aria-haspopup={currentProjectId ? undefined : "dialog"}
          disabled={downloading}
          onClick={() => void handleDownload()}
        >
          <Download size={13} />
          <span>{downloading ? "Preparing ZIP…" : "Download ZIP"}</span>
        </button>
        {exportOpen && (
          <ProjectZipDialog
            onClose={() => {
              setExportOpen(false);
              exportTrigger.current?.focus();
            }}
          />
        )}

        <Link
          href="/dashboard/notifications"
          className={cn(styles.iconBtn, isShaking && styles.shakingBell)}
          aria-label="Notifications"
        >
          <Bell size={17} />
          {hasUnread && <span className={styles.notifDot} />}
        </Link>

        <div className={styles.userMenu} ref={menuRef}>
          <button
            type="button"
            className={styles.userTrigger}
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-haspopup="menu"
          >
            {user ? (
              <Avatar
                name={user.name || "User"}
                src={user.avatarUrl || user.image}
                size="sm"
              />
            ) : (
              <div className={styles.avatarPlaceholder}>
                <UserIcon size={16} />
              </div>
            )}
          </button>

          {open && (
            <div className={styles.dropdown} role="menu">
              <div className={styles.dropdownHeader}>
                <span className={styles.dropdownName}>
                  {user?.name || "Architect User"}
                </span>
                <span className={styles.dropdownEmail}>
                  {user?.email || "architect@promptforge.ai"}
                </span>
              </div>
              <Link
                href="/settings#settings-profile"
                className={styles.dropdownItem}
                onClick={() => setOpen(false)}
              >
                <UserIcon size={15} />
                Profile
              </Link>
              <Link
                href="/settings"
                className={styles.dropdownItem}
                onClick={() => setOpen(false)}
              >
                <Settings size={15} />
                Preferences
              </Link>
              <Link
                href="/integrations"
                className={styles.dropdownItem}
                onClick={() => setOpen(false)}
              >
                <KeyRound size={15} />
                AI providers
              </Link>
              <button
                type="button"
                className={cn(styles.dropdownItem, styles.logoutItem)}
                onClick={() => {
                  setOpen(false);
                  void logout().catch((error: unknown) => {
                    toast({
                      title: "Could not sign out",
                      description: error instanceof Error ? error.message : "Please try again.",
                    });
                  });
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
