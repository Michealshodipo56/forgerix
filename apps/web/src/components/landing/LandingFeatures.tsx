"use client";

import {
  Briefcase,
  FileText,
  Network,
  Database,
  LayoutPanelLeft,
  Server,
  Webhook,
  ShieldCheck,
  Gauge,
  FlaskConical,
  Workflow,
} from "lucide-react";

import { Reveal } from "./Reveal";
import styles from "./landing.module.css";

const agents = [
  {
    icon: Briefcase,
    title: "BUSINESS ANALYSIS",
    desc: "Market insights, goals, and risk mapping before a line is written.",
    wide: true,
  },
  {
    icon: FileText,
    title: "PRD",
    desc: "Feature scope and success metrics.",
  },
  {
    icon: Network,
    title: "SYSTEM ARCHITECTURE",
    desc: "Services, flows, and tradeoffs.",
  },
  {
    icon: Database,
    title: "DATABASE DESIGN",
    desc: "Schema models and index strategy.",
  },
  {
    icon: LayoutPanelLeft,
    title: "FRONTEND BLUEPRINT",
    desc: "UI structure and component map.",
  },
  {
    icon: Server,
    title: "BACKEND BLUEPRINT",
    desc: "API layers and service contracts.",
  },
  {
    icon: Webhook,
    title: "API SPECIFICATION",
    desc: "Endpoints, requests, responses.",
  },
  {
    icon: ShieldCheck,
    title: "SECURITY REVIEW",
    desc: "Threats, controls, and hardening across every surface.",
    wide: true,
  },
  {
    icon: Gauge,
    title: "SCALABILITY",
    desc: "Bottlenecks and growth plans.",
  },
  {
    icon: FlaskConical,
    title: "TESTING STRATEGY",
    desc: "Unit, integration, E2E coverage.",
  },
  {
    icon: Workflow,
    title: "DEVOPS PIPELINE",
    desc: "CI/CD workflows and quality gates.",
  },
];

export function LandingFeatures() {
  return (
    <section id="features" className={styles.section}>
      <div
        className={`${styles.sectionAmbient} ${styles.sectionAmbientRight}`}
        aria-hidden
      />

      <div className={styles.sectionHead}>
        <Reveal variant="up">
          <span className={styles.sectionIndex}>◇ 02 — AGENTS</span>
          <span className={styles.sectionEyebrow}>FEATURES</span>
          <h2 className={styles.sectionTitle}>
            THE AGENT <span className={styles.purpleText}>NETWORK</span>
          </h2>
          <p className={styles.sectionLead}>
            Specialized agents generate every layer of your plan — from business
            analysis to deployment — orchestrated to hand off seamlessly.
          </p>
        </Reveal>
      </div>

      <div className={styles.bentoGrid}>
        {agents.map((agent, i) => (
          <Reveal
            key={agent.title}
            variant="up"
            delay={(i % 4) * 70}
            className={agent.wide ? styles.bentoWide : ""}
          >
            <article className={styles.bentoCard} data-cursor-hover>
              <span className={styles.bentoIcon}>
                <agent.icon size={20} strokeWidth={1.6} />
              </span>
              <div className={styles.bentoBody}>
                <h3 className={styles.bentoTitle}>{agent.title}</h3>
                <p className={styles.bentoDesc}>{agent.desc}</p>
              </div>
              <span className={styles.bentoGlow} aria-hidden />
            </article>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
