"use client";

import {
  LayoutDashboard,
  Bot,
  MessageSquareText,
  Globe,
  Bell,
  CreditCard,
  Settings,
  Layers,
  HelpCircle,
  Plus,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React from "react";

import { useNotifications } from "@/context/NotificationsContext";
import { prefetchProjects } from "@/lib/prefetch";

import styles from "./Sidebar.module.css";

function cn(...classes: (string | boolean | undefined)[]) {
  return classes.filter(Boolean).join(" ");
}

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  className?: string;
  onNewProjectClick?: () => void;
}

const NAV_MAIN = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Agents / API", href: "/dashboard/agents", icon: Bot },
  { label: "Prompts", href: "/dashboard/prompts", icon: MessageSquareText },
  { label: "Domains", href: "/dashboard/domains", icon: Globe },
  { label: "Notifications", href: "/dashboard/notifications", icon: Bell },
  { label: "Billing", href: "/dashboard/billing", icon: CreditCard },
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
  const { unreadCount } = useNotifications();

  return (
    <>
      <div
        className={cn(styles.mobileOverlay, isOpen && styles.mobileOverlayOpen)}
        onClick={onClose}
      />
      <aside
        className={cn(styles.sidebar, isOpen && styles.sidebarOpen, className)}
      >
        {/* ── Brand ── */}
        <div className={styles.brandSection}>
          <Link href="/dashboard" className={styles.brandLogo}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/landing/logo.webp"
              alt="PromptForge logo"
              width={32}
              height={32}
              className={styles.logoImg}
            />
            <div>
              <span className={styles.brandTitle}>PromptForge</span>
              <span className={styles.brandSubtitle}>AI Planning Engine</span>
            </div>
          </Link>
        </div>

        {/* ── New Project CTA ── */}
        <div className={styles.actionSection}>
          <Link
            href="/dashboard/projects/new"
            className={styles.newProjectBtn}
            onClick={() => {
              if (onNewProjectClick) onNewProjectClick();
              if (window.innerWidth <= 1024) onClose();
            }}
          >
            <Plus size={15} />
            <span>New Project</span>
          </Link>
        </div>

        {/* ── Main Nav ── */}
        <nav className={styles.navMain}>
          {NAV_MAIN.map((item) => {
            const isActive =
              pathname === item.href ||
              (item.href !== "/dashboard" && pathname.startsWith(item.href));
            const Icon = item.icon;
            const showBadge =
              item.href === "/dashboard/notifications" && unreadCount > 0;

            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(styles.navItem, isActive && styles.navItemActive)}
                onMouseEnter={() => {
                  if (
                    item.href === "/dashboard" ||
                    item.href.includes("dashboard")
                  ) {
                    prefetchProjects();
                  }
                }}
                onClick={() => {
                  if (window.innerWidth <= 1024) onClose();
                }}
              >
                <Icon size={17} className={styles.navIcon} />
                <span className={styles.navLabel}>{item.label}</span>
                {showBadge && (
                  <span className={styles.navBadge}>
                    {unreadCount > 99 ? "99+" : unreadCount}
                  </span>
                )}
                {isActive && <div className={styles.activeGlowLine} />}
              </Link>
            );
          })}
        </nav>

        {/* ── Upgrade to Pro Card ── */}
        <div className={styles.upgradeCard}>
          <div className={styles.upgradeHeader}>
            <div className={styles.upgradeIconCircle}>
              <Sparkles size={14} />
            </div>
            <span className={styles.upgradeTitle}>Upgrade to Pro</span>
          </div>
          <p className={styles.upgradeText}>
            Unlock unlimited projects, advanced AI models, and priority support.
          </p>
          <Link href="/dashboard/billing" className={styles.upgradeBtn}>
            Upgrade Now
          </Link>
        </div>

        {/* ── Bottom Nav ── */}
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
                <Icon size={15} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </aside>
    </>
  );
}
