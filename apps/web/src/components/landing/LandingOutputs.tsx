"use client";

import { useState } from "react";
import {
  FileText,
  Network,
  Database,
  Webhook,
  Terminal,
  FileDown,
} from "lucide-react";

import { CardHover } from "./CardHover";
import { OutputPreviewVisual } from "./OutputPreviewVisual";
import { Reveal } from "./Reveal";
import styles from "./sections.module.css";

const outputs = [
  {
    id: "prd",
    icon: FileText,
    title: "PRD & user stories",
  },
  {
    id: "arch",
    icon: Network,
    title: "System architecture",
  },
  {
    id: "db",
    icon: Database,
    title: "Database schema",
  },
  {
    id: "api",
    icon: Webhook,
    title: "API specification",
  },
  {
    id: "cursor",
    icon: Terminal,
    title: "Cursor-ready prompts",
  },
] as const;

const exports = ["Markdown", "PDF", "JSON", "ZIP bundle"];

export function LandingOutputs() {
  const [active, setActive] = useState<(typeof outputs)[number]["id"]>("prd");
  const current = outputs.find((o) => o.id === active) ?? outputs[0];

  return (
    <section className={styles.section} id="outputs">
      <div className={`${styles.glow} ${styles.glowLeft}`} aria-hidden />

      <div className={styles.split}>
        <Reveal variant="left" className={styles.copy}>
          <span className={styles.index}>◇ 02 — Deliverables</span>
          <span className={styles.eyebrow}>What you get</span>
          <h2 className={styles.title}>
            Production-ready <span className={styles.titleAccent}>artifacts</span>
          </h2>
          <p className={styles.lead}>
            Every layer of your product plan — structured, editable, and
            exportable. Not generic AI fluff — engineering-grade blueprints.
          </p>

          <div className={styles.outputTabs}>
            {outputs.map(({ id, icon: Icon, title }) => (
              <button
                key={id}
                type="button"
                className={`${styles.outputTab} ${active === id ? styles.outputTabActive : ""}`}
                onClick={() => setActive(id)}
                data-cursor-hover
              >
                <Icon size={16} />
                <span>{title}</span>
              </button>
            ))}
          </div>

          <div className={styles.exportRow}>
            {exports.map((fmt) => (
              <span key={fmt} className={styles.exportChip}>
                <FileDown size={12} />
                {fmt}
              </span>
            ))}
          </div>
        </Reveal>

        <Reveal variant="right" delay={100} className={styles.visual}>
          <CardHover max={2.5}>
            <div className={styles.previewPanel} data-cursor-hover>
              <div className={styles.previewHeader}>
                <current.icon size={18} />
                <span>{current.title}</span>
                <span className={styles.previewLive}>Live preview</span>
              </div>
              <OutputPreviewVisual id={current.id} />
              <div className={styles.previewShine} />
            </div>
          </CardHover>
        </Reveal>
      </div>
    </section>
  );
}
