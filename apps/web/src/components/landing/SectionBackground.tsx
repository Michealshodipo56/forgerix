"use client";

import styles from "./sections.module.css";

const orbs = [
  { className: styles.orbA, style: { top: "8%", left: "-5%" } },
  { className: styles.orbB, style: { top: "42%", right: "-8%" } },
  { className: styles.orbC, style: { bottom: "12%", left: "20%" } },
] as const;

const sparks = Array.from({ length: 12 }, (_, i) => ({
  id: i,
  top: `${10 + (i * 7) % 80}%`,
  left: `${(i * 13) % 95}%`,
  delay: `${i * 0.7}s`,
  size: i % 3 === 0 ? styles.sparkMd : styles.sparkSm,
}));

export function SectionBackground() {
  return (
    <div className={styles.ambient} aria-hidden>
      <div className={styles.ambientMesh} />
      <div className={styles.ambientGrid} />
      <div className={styles.ambientScanline} />
      {orbs.map((orb, i) => (
        <div
          key={i}
          className={`${styles.orb} ${orb.className}`}
          style={orb.style}
        />
      ))}
      {sparks.map((s) => (
        <span
          key={s.id}
          className={`${styles.spark} ${s.size}`}
          style={{ top: s.top, left: s.left, animationDelay: s.delay }}
        />
      ))}
    </div>
  );
}
