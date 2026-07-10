"use client";

import {
  ArrowRight,
  MessageSquareText,
  ScanSearch,
  Layers,
  ShieldCheck,
  Rocket,
} from "lucide-react";
import Link from "next/link";

import { Reveal } from "./Reveal";
import styles from "./landing.module.css";

const steps = [
  {
    icon: MessageSquareText,
    n: "01",
    title: "DESCRIBE",
    desc: "Tell PromptForge your idea in plain language — a sentence or a paragraph.",
  },
  {
    icon: ScanSearch,
    n: "02",
    title: "ANALYZE",
    desc: "Eleven specialized agents dissect scope, goals, risks, and constraints.",
  },
  {
    icon: Layers,
    n: "03",
    title: "GENERATE",
    desc: "PRDs, architecture, schemas, and API specs are produced in parallel.",
  },
  {
    icon: ShieldCheck,
    n: "04",
    title: "VALIDATE",
    desc: "Every layer is cross-checked for gaps, conflicts, and consistency.",
  },
  {
    icon: Rocket,
    n: "05",
    title: "SHIP",
    desc: "Export Cursor-ready prompts and start building in minutes, not weeks.",
  },
];

const stats = [
  { value: "11", label: "AI AGENTS" },
  { value: "10+", label: "DOC TYPES" },
  { value: "~5", label: "MINUTES" },
  { value: "100%", label: "VALIDATED" },
];

export function LandingProduct() {
  return (
    <section id="product" className={styles.section}>
      <div className={styles.sectionAmbient} aria-hidden />

      <div className={styles.sectionHead}>
        <Reveal variant="up">
          <span className={styles.sectionIndex}>◇ 01 — WORKFLOW</span>
          <span className={styles.sectionEyebrow}>HOW IT WORKS</span>
          <h2 className={styles.sectionTitle}>
            IDEA TO <span className={styles.purpleText}>PRODUCTION</span>
          </h2>
          <p className={styles.sectionLead}>
            One description in. A complete, validated blueprint out. Five stages,
            fully automated, ready before your coffee cools.
          </p>
        </Reveal>
      </div>

      <div className={styles.processTrack}>
        <div className={styles.processLine} aria-hidden />
        {steps.map((step, i) => (
          <Reveal key={step.n} variant="up" delay={i * 90}>
            <article className={styles.processStep} data-cursor-hover>
              <div className={styles.processStepTop}>
                <span className={styles.processIcon}>
                  <step.icon size={18} strokeWidth={1.75} />
                </span>
                <span className={styles.processNum}>{step.n}</span>
              </div>
              <h3 className={styles.processTitle}>{step.title}</h3>
              <p className={styles.processDesc}>{step.desc}</p>
            </article>
          </Reveal>
        ))}
      </div>

      <Reveal variant="up" delay={120}>
        <div className={styles.statBand}>
          {stats.map((s) => (
            <div key={s.label} className={styles.statBandItem}>
              <span className={styles.statBandValue}>{s.value}</span>
              <span className={styles.statBandLabel}>{s.label}</span>
            </div>
          ))}
          <Link href="/register" className={styles.statBandCta}>
            START FREE <ArrowRight size={14} strokeWidth={2} />
          </Link>
        </div>
      </Reveal>
    </section>
  );
}
