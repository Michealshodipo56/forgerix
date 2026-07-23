"use client";

import { AgentNetworkDiagram } from "./AgentNetworkDiagram";
import { Reveal } from "./Reveal";
import styles from "./sections.module.css";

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
            After you submit an idea, PromptForge spins up an agent network —
            not one generic model dump. Each agent owns a layer of the plan:
            market and goals, product requirements, system design, schemas,
            frontend and backend blueprints, API contracts, security,
            scalability, testing, and DevOps. They hand off to each other so
            every document stays aligned, then you export the full set and
            start building with confidence.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
