import {
  LayoutDashboard,
  Folder,
  History,
  Download,
  Settings,
  CreditCard,
  User,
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
}

const NAV_ITEMS = [
  { label: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  { label: "Projects", href: "/projects", icon: Folder },
  { label: "History", href: "/dashboard/history", icon: History },
  { label: "Exports", href: "/dashboard/exports", icon: Download },
  { label: "Profile", href: "/profile", icon: User },
  { label: "Billing", href: "/billing", icon: CreditCard },
  { label: "Settings", href: "/settings", icon: Settings },
];

export function Sidebar({ isOpen, onClose, className }: SidebarProps) {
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
        <nav className={styles.nav}>
          {NAV_ITEMS.map((item) => {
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
                <Icon size={18} />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
