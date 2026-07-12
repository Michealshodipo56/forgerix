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
import { Reveal } from "./Reveal";
import styles from "./sections.module.css";

const outputs = [
  {
    id: "prd",
    icon: FileText,
    title: "PRD & user stories",
    preview: "## Goals\n- Launch MVP in 6 weeks\n- Support 10k concurrent users\n\n## Core features\n1. Project workspace\n2. Multi-agent generation\n3. Export to Cursor",
  },
  {
    id: "arch",
    icon: Network,
    title: "System architecture",
    preview: "┌─────────┐     ┌─────────┐\n│  Web    │────▶│   API   │\n│ Next.js │     │ Fastify │\n└─────────┘     └────┬────┘\n                   │\n              ┌────▼────┐\n              │ Postgres│",
  },
  {
    id: "db",
    icon: Database,
    title: "Database schema",
    preview: "users (id, email, name)\nprojects (id, user_id, title)\ndocuments (id, project_id, type)\ngenerations (id, status, agent)",
  },
  {
    id: "api",
    icon: Webhook,
    title: "API specification",
    preview: "POST /api/v1/projects\nGET  /api/v1/projects/:id\nPOST /api/v1/generation/start\nGET  /api/v1/documents/:id",
  },
  {
    id: "cursor",
    icon: Terminal,
    title: "Cursor-ready prompts",
    preview: "Implement the Fastify auth module\nfrom the architecture doc. Use JWT +\nhttpOnly cookies. Match existing\nconventions in apps/api.",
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
              <pre className={styles.previewCode}>{current.preview}</pre>
              <div className={styles.previewShine} />
            </div>
          </CardHover>
        </Reveal>
      </div>
    </section>
  );
}
