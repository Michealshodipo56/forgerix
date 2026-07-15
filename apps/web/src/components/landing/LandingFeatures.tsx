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
  ArrowUpRight,
} from "lucide-react";

import { AgentNetworkDiagram } from "./AgentNetworkDiagram";
import { Reveal } from "./Reveal";
import { RevealItem, RevealStagger } from "./RevealStagger";
import styles from "./sections.module.css";

const agents = [
  {
    icon: Briefcase,
    title: "Business Analysis",
    desc: "Market insights, goals, and risk mapping before a line is written.",
  },
  { icon: FileText, title: "PRD", desc: "Feature scope and success metrics." },
  {
    icon: Network,
    title: "System Architecture",
    desc: "Services, flows, and tradeoffs.",
  },
  {
    icon: Database,
    title: "Database Design",
    desc: "Schema models and index strategy.",
  },
  {
    icon: LayoutPanelLeft,
    title: "Frontend Blueprint",
    desc: "UI structure and component map.",
  },
  {
    icon: Server,
    title: "Backend Blueprint",
    desc: "API layers and service contracts.",
  },
  {
    icon: Webhook,
    title: "API Specification",
    desc: "Endpoints, requests, responses.",
  },
  {
    icon: ShieldCheck,
    title: "Security Review",
    desc: "Threats, controls, and hardening across every surface.",
  },
  {
    icon: Gauge,
    title: "Scalability",
    desc: "Bottlenecks and growth plans.",
  },
  {
    icon: FlaskConical,
    title: "Testing Strategy",
    desc: "Unit, integration, E2E coverage.",
  },
  {
    icon: Workflow,
    title: "DevOps Pipeline",
    desc: "CI/CD workflows and quality gates.",
  },
];

export function LandingFeatures() {
  return (
    <section id="features" className={styles.section}>
      <div className={`${styles.glow} ${styles.glowLeft}`} aria-hidden />

      <div className={`${styles.split} ${styles.splitReverse}`}>
        <Reveal variant="left" className={styles.visual}>
          <div className={styles.diagramPanel}>
            <AgentNetworkDiagram />
          </div>
        </Reveal>

        <Reveal variant="right" delay={100} className={styles.copy}>
          <span className={styles.index}>◇ 03 — Agents</span>
          <span className={styles.eyebrow}>Features</span>
          <h2 className={styles.title}>
            The agent <span className={styles.titleAccent}>network</span>
          </h2>
          <p className={styles.lead}>
            Specialized agents generate every layer of your plan — from business
            analysis to deployment — orchestrated to hand off seamlessly.
          </p>
        </Reveal>
      </div>

      <Reveal variant="up" className={styles.agentGridHead}>
        <span className={styles.agentGridEyebrow}>
          Specialized by design
        </span>
        <h2 className={styles.agentGridTitle}>
          Eleven agents. <span className={styles.titleAccent}>One blueprint.</span>
        </h2>
      </Reveal>

      <RevealStagger className={styles.agentGrid} stagger={0.06}>
        {agents.map((agent) => (
          <RevealItem key={agent.title}>
            <article className={styles.agentCard} data-cursor-hover>
              <span className={styles.agentCardArrow} aria-hidden>
                <ArrowUpRight size={14} strokeWidth={2} />
              </span>
              <span className={styles.agentIcon}>
                <agent.icon size={20} strokeWidth={1.6} />
              </span>
              <h3 className={styles.agentTitle}>{agent.title}</h3>
              <p className={styles.agentDesc}>{agent.desc}</p>
            </article>
          </RevealItem>
        ))}
      </RevealStagger>
    </section>
  );
}
