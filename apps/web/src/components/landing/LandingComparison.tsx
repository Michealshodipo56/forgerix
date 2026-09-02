"use client";

import { X, Check } from "lucide-react";

import { Reveal } from "./Reveal";
import styles from "./sections.module.css";

const chatDrawbacks = [
  "Unstructured conversations",
  "Manual copy & paste",
  "Easy to miss important details",
  "No project memory",
  "Hard to organize outputs",
];

const forgeBenefits = [
  "Structured project pipeline",
  "Specialized 11 agents",
  "Complete, production-ready docs",
  "Organized workspace",
  "One-click export",
];

export function LandingComparison() {
  return (
    <section className={styles.saasSection} id="comparison">
      <div className={styles.saasLayout}>
        <Reveal variant="left" className={styles.saasCopy}>
          <span className={styles.eyebrow}>WHY PROMPTFORGE?</span>
          <h2 className={styles.saasTitle}>
            Built for <span className={styles.titleAccent}>builders</span>, not just chat
          </h2>
        </Reveal>

        <Reveal variant="right" delay={100} className={styles.saasVisual}>
          <div className={styles.compCardsContainer}>
            <div className={styles.compCardNegative}>
              <h3 className={styles.compCardTitle}>Traditional AI Chat</h3>
              <ul className={styles.compList}>
                {chatDrawbacks.map((item) => (
                  <li key={item}>
                    <span className={styles.compIconNegative}>
                      <X size={12} />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className={styles.compVsBadge}>VS</div>

            <div className={styles.compCardPositive}>
              <h3 className={styles.compCardTitle}>PromptForge</h3>
              <ul className={styles.compList}>
                {forgeBenefits.map((item) => (
                  <li key={item}>
                    <span className={styles.compIconPositive}>
                      <Check size={12} strokeWidth={3} />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
