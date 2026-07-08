"use client";

import { Menu, Bell, LogOut, Settings, User as UserIcon } from "lucide-react";
import Link from "next/link";
import React, { useEffect, useRef, useState } from "react";

import { Avatar } from "@/components/foundation/Avatar";
import { Button } from "@/components/foundation/Button";
import { useAuth } from "@/lib/auth";
import { cn } from "@/lib/utils";

import styles from "./Navbar.module.css";

interface NavbarProps {
  onMenuClick?: () => void;
  className?: string;
}

export function Navbar({ onMenuClick, className }: NavbarProps) {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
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

  return (
    <header className={cn(styles.navbar, className)}>
      <div className={styles.left}>
        {onMenuClick && (
          <button
            className={styles.mobileMenuBtn}
            onClick={onMenuClick}
            aria-label="Toggle Navigation"
          >
            <Menu size={20} />
          </button>
        )}
        <Link href="/dashboard" className={styles.logo}>
          PromptForge
        </Link>
      </div>
      <div className={styles.right}>
        <Button variant="ghost" size="sm" aria-label="Notifications">
          <Bell size={20} />
        </Button>

        <div className={styles.userMenu} ref={menuRef}>
          <button
            type="button"
            className={styles.userTrigger}
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-haspopup="menu"
          >
            {user ? (
              <Avatar name={user.name} src={user.avatarUrl} size="sm" />
            ) : (
              <UserIcon size={20} />
            )}
          </button>

          {open && user && (
            <div className={styles.dropdown} role="menu">
              <div className={styles.dropdownHeader}>
                <span className={styles.dropdownName}>{user.name}</span>
                <span className={styles.dropdownEmail}>{user.email}</span>
              </div>
              <Link
                href="/profile"
                className={styles.dropdownItem}
                onClick={() => setOpen(false)}
              >
                <UserIcon size={16} />
                Profile
              </Link>
              <Link
                href="/settings"
                className={styles.dropdownItem}
                onClick={() => setOpen(false)}
              >
                <Settings size={16} />
                Settings
              </Link>
              <button
                type="button"
                className={styles.dropdownItem}
                onClick={() => {
                  setOpen(false);
                  void logout();
                }}
              >
                <LogOut size={16} />
                Sign out
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
