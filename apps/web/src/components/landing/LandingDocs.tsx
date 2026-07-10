"use client";

import {
  BookOpen,
  Rocket,
  Puzzle,
  Code2,
  GraduationCap,
  LifeBuoy,
  ArrowUpRight,
} from "lucide-react";
import Link from "next/link";

import { Reveal } from "./Reveal";
import styles from "./landing.module.css";

const resources = [
  {
    icon: Rocket,
    title: "QUICK START",
    desc: "Go from idea to first blueprint in under five minutes.",
    tag: "GUIDE",
  },
  {
    icon: BookOpen,
    title: "DOCUMENTATION",
    desc: "Every agent, output, and export format explained in depth.",
    tag: "REFERENCE",
  },
  {
    icon: Puzzle,
    title: "INTEGRATIONS",
    desc: "Connect PromptForge to Cursor, GitHub, and your stack.",
    tag: "CONNECT",
  },
  {
    icon: Code2,
    title: "API ACCESS",
    desc: "Generate blueprints programmatically from your own tools.",
    tag: "DEVELOPERS",
  },
  {
    icon: GraduationCap,
    title: "TEMPLATES",
    desc: "Battle-tested starting points for common project types.",
    tag: "LIBRARY",
  },
  {
    icon: LifeBuoy,
    title: "SUPPORT",
    desc: "Answers, best practices, and a community of builders.",
    tag: "HELP",
  },
];

export function LandingDocs() {
  return (
    <section id="docs" className={styles.section}>
      <div
        className={`${styles.sectionAmbient} ${styles.sectionAmbientRight}`}
        aria-hidden
      />

      <div className={styles.sectionHead}>
        <Reveal variant="up">
          <span className={styles.sectionIndex}>◇ 04 — RESOURCES</span>
          <span className={styles.sectionEyebrow}>DOCUMENTATION</span>
          <h2 className={styles.sectionTitle}>
            EVERYTHING <span className={styles.purpleText}>CONNECTED</span>
          </h2>
          <p className={styles.sectionLead}>
            From your first project to production — the knowledge, tools, and
            references you need, all in one place.
          </p>
        </Reveal>
      </div>

      <div className={styles.docsGrid}>
        {resources.map((res, i) => (
          <Reveal key={res.title} variant="up" delay={(i % 3) * 80}>
            <Link href="/register" className={styles.resourceCard} data-cursor-hover>
              <div className={styles.resourceTop}>
                <span className={styles.resourceIcon}>
                  <res.icon size={20} strokeWidth={1.6} />
                </span>
                <span className={styles.resourceTag}>{res.tag}</span>
              </div>
              <h3 className={styles.resourceTitle}>{res.title}</h3>
              <p className={styles.resourceDesc}>{res.desc}</p>
              <span className={styles.resourceArrow}>
                <ArrowUpRight size={16} strokeWidth={2} />
              </span>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
