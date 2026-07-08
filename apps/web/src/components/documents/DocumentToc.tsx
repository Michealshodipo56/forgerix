"use client";

import { List } from "lucide-react";
import React from "react";

import type { TocItem } from "./markdown-utils";

import styles from "./DocumentToc.module.css";

interface DocumentTocProps {
  items: TocItem[];
  activeId: string | null;
  onSelect: (id: string) => void;
}

export function DocumentToc({ items, activeId, onSelect }: DocumentTocProps) {
  if (items.length === 0) {
    return (
      <aside className={styles.toc}>
        <div className={styles.header}>
          <List size={16} />
          <span>Contents</span>
        </div>
        <p className={styles.empty}>No headings found</p>
      </aside>
    );
  }

  return (
    <aside className={styles.toc}>
      <div className={styles.header}>
        <List size={16} />
        <span>Contents</span>
      </div>
      <nav className={styles.nav} aria-label="Table of contents">
        {items.map((item) => (
          <button
            key={item.id}
            type="button"
            className={`${styles.item} ${styles[`level${item.level}`]} ${
              activeId === item.id ? styles.active : ""
            }`}
            onClick={() => onSelect(item.id)}
          >
            {item.text}
          </button>
        ))}
      </nav>
    </aside>
  );
}
