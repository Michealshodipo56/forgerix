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

import { Counter } from "./Counter";
import { Reveal } from "./Reveal";
import { RevealItem, RevealStagger } from "./RevealStagger";
import { WorkflowDiagram } from "./WorkflowDiagram";
import styles from "./sections.module.css";

const steps = [
  {
    icon: MessageSquareText,
    n: "01",
    title: "Describe",
    desc: "Share your idea in plain language — scope, goals, and constraints.",
  },
  {
    icon: ScanSearch,
    n: "02",
    title: "Analyze",
    desc: "Eleven agents dissect feasibility, risks, and technical requirements.",
  },
  {
    icon: Layers,
    n: "03",
    title: "Generate",
    desc: "PRDs, architecture, schemas, and API specs produced in parallel.",
  },
  {
    icon: ShieldCheck,
    n: "04",
    title: "Validate",
    desc: "Cross-layer consistency checks catch gaps before you write code.",
  },
  {
    icon: Rocket,
    n: "05",
    title: "Ship",
    desc: "Export Cursor-ready prompts and start building in minutes.",
  },
];

const metrics = [
  { value: "11", label: "AI agents" },
  { value: "10+", label: "Doc types" },
  { value: "~5", label: "Minutes" },
];

export function LandingProduct() {
  return (
    <section id="product" className={styles.section}>
      <div className={`${styles.glow} ${styles.glowRight}`} aria-hidden />

      <div className={styles.split}>
        <Reveal variant="left" className={styles.copy}>
          <span className={styles.index}>◇ 01 — Workflow</span>
          <span className={styles.eyebrow}>How it works</span>
          <h2 className={styles.title}>
            Idea to <span className={styles.titleAccent}>production</span>
          </h2>
          <p className={styles.lead}>
            One description in. A complete, validated blueprint out. Five
            automated stages — ready before your coffee cools.
          </p>
        </Reveal>

        <Reveal variant="right" delay={100} className={styles.visual}>
          <div className={styles.diagramPanel}>
            <WorkflowDiagram />
          </div>
        </Reveal>
      </div>

      <RevealStagger className={styles.stepsRow} stagger={0.07}>
        {steps.map((step) => (
          <RevealItem key={step.n}>
            <article className={styles.stepCard} data-cursor-hover>
              <span className={styles.stepNum}>{step.n}</span>
              <span className={styles.stepIcon}>
                <step.icon size={18} strokeWidth={1.75} />
              </span>
              <h3 className={styles.stepTitle}>{step.title}</h3>
              <p className={styles.stepDesc}>{step.desc}</p>
            </article>
          </RevealItem>
        ))}
      </RevealStagger>

      <Reveal delay={120}>
        <div className={styles.metrics}>
          {metrics.map((m) => (
            <div key={m.label}>
              <div className={styles.metricValue}>
                <Counter value={m.value} />
              </div>
              <div className={styles.metricLabel}>{m.label}</div>
            </div>
          ))}
          <Link href="/register" className={styles.metricCta}>
            Start free <ArrowRight size={14} />
          </Link>
        </div>
      </Reveal>
    </section>
  );
}
