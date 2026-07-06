"use client";

import {
  FileText,
  GitBranch,
  Code2,
  History,
  Download,
  ShieldCheck,
  Layers,
  Terminal,
} from "lucide-react";
import { Reveal, motionStyles } from "./motion";
import styles from "./landing.module.css";

const features = [
  {
    icon: FileText,
    title: "Complete Blueprints",
    description:
      "Generate PRDs, architecture, database schemas, API designs, and more.",
  },
  {
    icon: GitBranch,
    title: "Multi-Agent Pipeline",
    description:
      "Specialized AI agents work together to create comprehensive documentation.",
  },
  {
    icon: Code2,
    title: "AI-Ready Prompts",
    description: "Get enterprise-ready prompts for Claude, GPT, and more.",
  },
  {
    icon: History,
    title: "Version History",
    description:
      "Track every version, compare changes, and rollback anytime.",
  },
  {
    icon: Download,
    title: "Export Anywhere",
    description:
      "Export to Markdown, PDF, JSON, or integrate with GitHub.",
  },
  {
    icon: ShieldCheck,
    title: "Validate & Refine",
    description:
      "Built-in validation and refinement for production-ready specs.",
  },
  {
    icon: Layers,
    title: "Reusable Workspaces",
    description: "Organize, plan, and scale your project architecture.",
  },
  {
    icon: Terminal,
    title: "Built for Developers",
    description:
      "Designed for developers, with collaborative workflows built-in.",
  },
];

export function FeaturesGrid() {
  return (
    <section className={styles.features}>
      <div className={styles.container}>
        <Reveal>
          <h2 className={styles.sectionTitle}>
            Everything you need to plan and ship better software
          </h2>
        </Reveal>
        <Reveal delay={80}>
          <p className={styles.sectionSubtitle}>
            AI-powered. Developer-first. Built for real projects.
          </p>
        </Reveal>

        <div className={styles.featureGrid}>
          {features.map((feature, index) => {
            const Icon = feature.icon;
            return (
              <Reveal key={feature.title} delay={index * 60} variant="fade" inline>
                <div
                  className={`${styles.featureCard} ${motionStyles.glassCard}`}
                  style={{ animationDelay: `${index * -0.9}s` }}
                >
                  <div className={styles.featureIcon}>
                    <Icon size={22} />
                  </div>
                  <h3 className={styles.featureTitle}>{feature.title}</h3>
                  <p className={styles.featureDesc}>{feature.description}</p>
                </div>
              </Reveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
