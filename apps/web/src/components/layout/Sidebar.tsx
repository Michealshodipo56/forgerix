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
  MessageSquareText,
  Globe,
  ChevronRight,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React, { useState } from "react";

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

// Quick prompt suggestions
const PROMPT_EXAMPLES = [
  "Design a SaaS billing system",
  "Build a multi-tenant API",
  "Architect a real-time chat backend",
];

// Domain presets
const DOMAINS = [
  { label: "FinTech", color: "#059669" },
  { label: "HealthTech", color: "#0284c7" },
  { label: "EdTech", color: "#7c3aed" },
  { label: "E-Commerce", color: "#d97706" },
  { label: "DevTools", color: "#5b42f3" },
];

export function Sidebar({
  isOpen,
  onClose,
  className,
  onNewProjectClick,
}: SidebarProps) {
  const pathname = usePathname();
  const [activeDomain, setActiveDomain] = useState("DevTools");
  const [promptIdx, setPromptIdx] = useState(0);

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
              src="/logo.webp"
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
          <button
            type="button"
            className={styles.newProjectBtn}
            onClick={() => {
              if (onNewProjectClick) onNewProjectClick();
              if (window.innerWidth <= 1024) onClose();
            }}
          >
            <Plus size={15} />
            <span>New Project</span>
          </button>
        </div>

        {/* ── Main Nav ── */}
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
                <Icon size={17} className={styles.navIcon} />
                <span>{item.label}</span>
                {isActive && <div className={styles.activeGlowLine} />}
              </Link>
            );
          })}
        </nav>

        {/* ── Prompt Launcher ── */}
        <div className={styles.widgetSection}>
          <div className={styles.widgetHeader}>
            <MessageSquareText size={13} className={styles.widgetIcon} />
            <span>Quick Prompt</span>
          </div>
          <div className={styles.promptBox}>
            <p className={styles.promptText}>{PROMPT_EXAMPLES[promptIdx]}</p>
            <button
              type="button"
              className={styles.promptCycleBtn}
              onClick={() => setPromptIdx((i) => (i + 1) % PROMPT_EXAMPLES.length)}
              aria-label="Next prompt"
            >
              <ChevronRight size={14} />
            </button>
          </div>
          <button
            type="button"
            className={styles.launchPromptBtn}
            onClick={() => {
              if (onNewProjectClick) onNewProjectClick();
              if (window.innerWidth <= 1024) onClose();
            }}
          >
            <Sparkles size={12} />
            <span>Launch with AI</span>
          </button>
        </div>

        {/* ── Domain Filter ── */}
        <div className={styles.widgetSection}>
          <div className={styles.widgetHeader}>
            <Globe size={13} className={styles.widgetIcon} />
            <span>Domain Focus</span>
          </div>
          <div className={styles.domainGrid}>
            {DOMAINS.map((d) => (
              <button
                key={d.label}
                type="button"
                className={cn(
                  styles.domainChip,
                  activeDomain === d.label && styles.domainChipActive
                )}
                style={
                  activeDomain === d.label
                    ? ({ "--chip-color": d.color } as React.CSSProperties)
                    : undefined
                }
                onClick={() => setActiveDomain(d.label)}
              >
                {d.label}
              </button>
            ))}
          </div>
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
