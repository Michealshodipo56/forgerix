"use client";

import { Home, Box, LayoutGrid, FileText, HelpCircle, Sun } from "lucide-react";
import Link from "next/link";

import styles from "./landing.module.css";

export function GlassRail() {
  return (
    <aside className={styles.glassRail} aria-label="Site sidebar">
      <div className={styles.railTop}>
        <Link href="/" aria-label="PromptForge Home" className={styles.railLogoLink}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/landing/logo.webp"
            alt="PromptForge Logo"
            width={38}
            height={38}
            className={styles.railLogo}
          />
        </Link>
      </div>

      <div className={styles.railNavIcons}>
        <div className={`${styles.railIconBox} ${styles.railIconActive}`}>
          <Home size={16} />
        </div>
        <div className={styles.railIconBox}>
          <Box size={16} />
        </div>
        <div className={styles.railIconBox}>
          <LayoutGrid size={16} />
        </div>
        <div className={styles.railIconBox}>
          <FileText size={16} />
        </div>
        <div className={styles.railIconBox}>
          <HelpCircle size={16} />
        </div>
      </div>

      <div className={styles.verticalCopyright}>
        © 2024 PROMPTFORGE. ALL RIGHTS RESERVED.
      </div>

      <div className={styles.railBottom}>
        <button type="button" className={styles.railThemeBtn} aria-label="Toggle theme">
          <Sun size={15} />
        </button>
      </div>
    </aside>
  );
}
