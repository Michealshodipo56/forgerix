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

import { AppEntryLink as Link } from "./AppEntryLink";
import { Reveal } from "./Reveal";
import { RevealItem, RevealStagger } from "./RevealStagger";
import styles from "./sections.module.css";

const resources = [
  {
    icon: Rocket,
    title: "Getting Started",
    desc: "Start with a focused three-document plan or run your configured blueprint.",
    tag: "Guide",
  },
  {
    icon: BookOpen,
    title: "Documentation",
    desc: "Every agent, output, and export format explained in depth.",
    tag: "Reference",
  },
  {
    icon: Puzzle,
    title: "Integrations",
    desc: "Connect PromptForge to Cursor, GitHub, and your stack.",
    tag: "Connect",
  },
  {
    icon: Code2,
    title: "API Access",
    desc: "Generate blueprints programmatically from your own tools.",
    tag: "Developers",
  },
  {
    icon: GraduationCap,
    title: "Templates",
    desc: "Battle-tested starting points for common project types.",
    tag: "Library",
  },
  {
    icon: LifeBuoy,
    title: "Support",
    desc: "Answers, best practices, and a community of builders.",
    tag: "Help",
  },
];

export function LandingDocs() {
  return (
    <section id="docs" className={styles.section}>
      <div className={`${styles.glow} ${styles.glowLeft}`} aria-hidden />

      <Reveal>
        <span className={styles.index}>◇ 06 — Resources</span>
        <span className={styles.eyebrow}>Documentation</span>
        <h2 className={styles.title}>
          Everything <span className={styles.titleAccent}>connected</span>
        </h2>
        <p className={styles.lead}>
          From your first project to production — the knowledge, tools, and
          references you need, all in one place.
        </p>
      </Reveal>

      <RevealStagger className={styles.docsGrid} stagger={0.07}>
        {resources.map((res) => (
          <RevealItem key={res.title}>
            <Link href="/register" className={styles.docCard} data-cursor-hover>
              <div className={styles.docTop}>
                <span className={styles.docIcon}>
                  <res.icon size={20} strokeWidth={1.6} />
                </span>
                <span className={styles.docTag}>{res.tag}</span>
              </div>
              <h3 className={styles.docTitle}>{res.title}</h3>
              <p className={styles.docDesc}>{res.desc}</p>
              <span className={styles.docArrow}>
                <ArrowUpRight size={16} />
              </span>
            </Link>
          </RevealItem>
        ))}
      </RevealStagger>
    </section>
  );
}
