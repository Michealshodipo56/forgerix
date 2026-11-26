"use client";

import {
  ArrowUp,
  Box,
  FileText,
  HelpCircle,
  Home,
  LayoutGrid,
} from "lucide-react";
import Link from "next/link";

import styles from "./landing.module.css";

const RAIL_LINKS = [
  { href: "#product", label: "Product", icon: Box },
  { href: "#agents", label: "Features", icon: LayoutGrid },
  { href: "#docs", label: "Docs", icon: FileText },
  { href: "#faq", label: "FAQ", icon: HelpCircle },
];

export function GlassRail() {
  const scrollToTop = () => {
    window.scrollTo({
      top: 0,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
    });
  };

  return (
    <aside className={styles.glassRail} aria-label="Site sidebar">
      <div className={styles.railTop}>
        <Link
          href="/"
          aria-label="PromptForge Home"
          className={styles.railLogoLink}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/landing/logo.webp"
            alt="PromptForge Logo"
            width={34}
            height={34}
            className={styles.railLogo}
          />
        </Link>
      </div>

      <nav className={styles.railNavIcons} aria-label="Section links">
        <Link
          href="/"
          aria-label="Home"
          className={`${styles.railIconBox} ${styles.railIconActive}`}
        >
          <Home size={16} />
        </Link>
        {RAIL_LINKS.map(({ href, label, icon: Icon }) => (
          <a
            key={href}
            href={href}
            aria-label={label}
            className={styles.railIconBox}
          >
            <Icon size={16} />
          </a>
        ))}
      </nav>

      <div className={styles.verticalCopyright}>
        © 2024 PROMPTFORGE. ALL RIGHTS RESERVED.
      </div>

      <div className={styles.railBottom}>
        <button
          type="button"
          className={styles.railActionBtn}
          aria-label="Scroll to top"
          onClick={scrollToTop}
        >
          <ArrowUp size={15} />
        </button>
      </div>
    </aside>
  );
}
