"use client";

import {
  LayoutDashboard,
  Bot,
  FileCode,
  History,
  Settings,
  Layers,
  HelpCircle,
  Plus,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React from "react";

import { cn } from "@/lib/utils";

import styles from "./Sidebar.module.css";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  className?: string;
  onNewProjectClick?: () => void;
}

const NAV_MAIN = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Agents", href: "/dashboard/agents", icon: Bot },
  { label: "Blueprints", href: "/dashboard/blueprints", icon: FileCode },
  { label: "History", href: "/dashboard/history", icon: History },
  { label: "Settings", href: "/settings", icon: Settings },
];

const NAV_BOTTOM = [
  { label: "Workspace", href: "/workspace", icon: Layers },
  { label: "Help", href: "/help", icon: HelpCircle },
];

export function Sidebar({
  isOpen,
  onClose,
  className,
  onNewProjectClick,
}: SidebarProps) {
  const pathname = usePathname();

  return (
    <>
      <div
        className={cn(styles.mobileOverlay, isOpen && styles.mobileOverlayOpen)}
        onClick={onClose}
      />
      <aside
        className={cn(styles.sidebar, isOpen && styles.sidebarOpen, className)}
      >
        <div className={styles.brandSection}>
          <Link href="/dashboard" className={styles.brandLogo}>
            <div className={styles.logoMark} />
            <div>
              <span className={styles.brandTitle}>PromptForge</span>
              <span className={styles.brandSubtitle}>AI Planning Engine</span>
            </div>
          </Link>
        </div>

        <div className={styles.actionSection}>
          <button
            type="button"
            className={styles.newProjectBtn}
            onClick={() => {
              if (onNewProjectClick) onNewProjectClick();
              if (window.innerWidth <= 1024) onClose();
            }}
          >
            <Plus size={16} />
            <span>New Project</span>
          </button>
        </div>

        <nav className={styles.navMain}>
          {NAV_MAIN.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));
            const Icon = item.icon;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(styles.navItem, isActive && styles.navItemActive)}
                onClick={() => {
                  if (window.innerWidth <= 1024) onClose();
                }}
              >
                <Icon size={18} className={styles.navIcon} />
                <span>{item.label}</span>
                {isActive && <div className={styles.activeGlowLine} />}
              </Link>
            );
          })}
        </nav>

        <div className={styles.bottomSection}>
          {NAV_BOTTOM.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={styles.bottomNavItem}
                onClick={() => {
                  if (window.innerWidth <= 1024) onClose();
                }}
              >
                <Icon size={16} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </aside>
    </>
  );
}
