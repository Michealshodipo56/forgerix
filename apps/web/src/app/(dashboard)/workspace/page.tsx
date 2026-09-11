"use client";

import { Layers, ArrowRight } from "lucide-react";
import Link from "next/link";
import React from "react";

import styles from "./page.module.css";

export default function WorkspacePage() {
  return (
    <div className={styles.container}>
      <div className={styles.card}>
        <div className={styles.iconWrap}>
          <Layers size={32} />
        </div>
        <span className={styles.badge}>Coming Soon</span>
        <h1 className={styles.title}>Workspace</h1>
        <p className={styles.subtitle}>
          A unified view of your team, shared projects, and workspace-wide
          activity is on the way. In the meantime, you can already invite
          teammates and manage your workspace from Settings.
        </p>
        <Link href="/settings" className={styles.settingsLink}>
          Go to Workspace Settings
          <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
}
