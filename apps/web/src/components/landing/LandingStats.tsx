"use client";

import styles from "./landing.module.css";
import { RevealItem, RevealStagger } from "./RevealStagger";

const stats = [
  { value: "11+", label: ["AI AGENTS", "PIPELINE"] },
  { value: "10+", label: ["DOCUMENT", "TYPES"] },
  { value: "LIVE", label: ["GENERATION", "PROGRESS"] },
  { value: "∞", label: ["POSSIBILITIES", "UNLOCKED"] },
];

export function LandingStats() {
  return (
    <RevealStagger className={styles.statsBar} stagger={0.08}>
      {stats.map((stat, index) => (
        <RevealItem key={stat.value} className={styles.statRow}>
          {index > 0 && <div className={styles.statDivider} />}
          <div className={styles.statItem}>
            <span className={styles.crosshair}>•</span>
            <div>
              <div className={styles.statValue}>{stat.value}</div>
              <div className={styles.statLabel}>
                {stat.label[0]}
                <br />
                {stat.label[1]}
              </div>
            </div>
          </div>
        </RevealItem>
      ))}
    </RevealStagger>
  );
}
