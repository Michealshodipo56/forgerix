import { Menu, Bell, User } from "lucide-react";
import Link from "next/link";
import React from "react";

import { Button } from "@/components/foundation/Button";
import { cn } from "@/lib/utils";

import styles from "./Navbar.module.css";

interface NavbarProps {
  onMenuClick?: () => void;
  className?: string;
}

export function Navbar({ onMenuClick, className }: NavbarProps) {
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
        <Button variant="ghost" size="sm" aria-label="User Profile">
          <User size={20} />
        </Button>
      </div>
    </header>
  );
}
