"use client";

import {
  Briefcase,
  Database,
  FlaskConical,
  LayoutPanelLeft,
  Network,
  Server,
  ShieldCheck,
  Workflow,
} from "lucide-react";

import { AgentNetworkDiagram } from "./AgentNetworkDiagram";
import { Reveal } from "./Reveal";
import styles from "./sections.module.css";

const highlights = [
  {
    icon: Briefcase,
    title: "Business → PRD",
    desc: "Goals and requirements before architecture starts.",
  },
  {
    icon: Network,
    title: "Architecture",
    desc: "Services, data flow, and technical tradeoffs.",
  },
  {
    icon: Database,
    title: "Data & API",
    desc: "Schemas and contracts that stay in sync.",
  },
  {
    icon: LayoutPanelLeft,
    title: "Frontend map",
    desc: "Screens and component structure for the UI.",
  },
  {
    icon: Server,
    title: "Backend blueprint",
    desc: "Layers, services, and integration points.",
  },
  {
    icon: ShieldCheck,
    title: "Security & scale",
    desc: "Threats, controls, and growth paths reviewed.",
  },
  {
    icon: FlaskConical,
    title: "Testing plan",
    desc: "Unit, integration, and E2E coverage mapped.",
  },
  {
    icon: Workflow,
    title: "DevOps pipeline",
    desc: "CI/CD gates ready for the first deploy.",
  },
];

export function LandingFeatures() {
  return (
    <section id="features" className={`${styles.section} ${styles.saasSection}`}>
      <div className={styles.saasLayout}>
        <Reveal variant="left" className={styles.saasCopy}>
          <span className={styles.index}>◇ 03 — Agents</span>
          <span className={styles.eyebrow}>Agent network</span>
          <h2 className={styles.saasTitle}>
            Eleven specialists.{" "}
            <span className={styles.titleAccent}>One plan.</span>
          </h2>
          <p className={styles.saasLead}>
            PromptForge does not ask one model to invent everything. Eleven
            agents each own a layer of your plan, hand off cleanly, and keep
            every document aligned before you write code.
          </p>

          <div className={styles.capabilityGrid}>
            {highlights.map(({ icon: Icon, title, desc }) => (
              <article key={title} className={styles.capabilityCard}>
                <span className={styles.capabilityIcon}>
                  <Icon size={16} strokeWidth={1.75} />
                </span>
                <div>
                  <h3>{title}</h3>
                  <p>{desc}</p>
                </div>
              </article>
            ))}
          </div>
        </Reveal>

        <Reveal variant="right" delay={80} className={styles.saasVisual}>
          <div className={styles.appFrame}>
            <div className={styles.appFrameBody}>
              <AgentNetworkDiagram />
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
