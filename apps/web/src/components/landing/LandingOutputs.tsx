"use client";

import {
  FileText,
  Network,
  Database,
  Webhook,
  Terminal,
  FileDown,
} from "lucide-react";
import { useState } from "react";

import { OutputPreviewVisual } from "./OutputPreviewVisual";
import { Reveal } from "./Reveal";
import styles from "./sections.module.css";

const outputs = [
  {
    id: "prd",
    icon: FileText,
    title: "PRD & user stories",
    hint: "Goals, scope, acceptance criteria",
  },
  {
    id: "arch",
    icon: Network,
    title: "System architecture",
    hint: "Services, flows, tradeoffs",
  },
  {
    id: "db",
    icon: Database,
    title: "Database schema",
    hint: "Models, relations, indexes",
  },
  {
    id: "api",
    icon: Webhook,
    title: "API specification",
    hint: "Endpoints and contracts",
  },
  {
    id: "cursor",
    icon: Terminal,
    title: "Cursor-ready prompts",
    hint: "Task prompts for your IDE",
  },
] as const;

const exports = ["Markdown", "PDF", "JSON", "ZIP"];

export function LandingOutputs() {
  const [active, setActive] = useState<(typeof outputs)[number]["id"]>("prd");
  const current = outputs.find((o) => o.id === active) ?? outputs[0];

  return (
    <section id="outputs" className={`${styles.section} ${styles.saasSection}`}>
      <Reveal className={styles.saasIntro}>
        <span className={styles.index}>◇ 02 — Deliverables</span>
        <span className={styles.eyebrow}>What you get</span>
        <h2 className={styles.saasTitle}>
          Production-ready <span className={styles.titleAccent}>artifacts</span>
        </h2>
        <p className={styles.saasLead}>
          Structured docs you can edit, share, and export — the same layers a
          senior team would write before coding.
        </p>
      </Reveal>

      <Reveal delay={60}>
        <div className={styles.workspace}>
          <aside className={styles.workspaceNav} aria-label="Deliverable types">
            <p className={styles.workspaceNavLabel}>Documents</p>
            <div className={styles.outputTabs}>
              {outputs.map(({ id, icon: Icon, title, hint }) => (
                <button
                  key={id}
                  type="button"
                  className={`${styles.outputTab} ${active === id ? styles.outputTabActive : ""}`}
                  onClick={() => setActive(id)}
                  data-cursor-hover
                >
                  <span className={styles.outputTabIcon}>
                    <Icon size={15} strokeWidth={1.75} />
                  </span>
                  <span className={styles.outputTabText}>
                    <span className={styles.outputTabTitle}>{title}</span>
                    <span className={styles.outputTabHint}>{hint}</span>
                  </span>
                </button>
              ))}
            </div>
            <div className={styles.exportRow}>
              {exports.map((fmt) => (
                <span key={fmt} className={styles.exportChip}>
                  <FileDown size={11} />
                  {fmt}
                </span>
              ))}
            </div>
          </aside>

          <div className={styles.workspacePreview}>
            <div className={styles.previewPanel}>
              <div className={styles.previewHeader}>
                <current.icon size={16} strokeWidth={1.75} />
                <span>{current.title}</span>
                <span className={styles.previewLive}>Live preview</span>
              </div>
              <OutputPreviewVisual id={current.id} />
            </div>
          </div>
        </div>
      </Reveal>
    </section>
  );
}
