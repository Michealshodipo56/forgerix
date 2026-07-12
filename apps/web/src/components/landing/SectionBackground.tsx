import styles from "./sections.module.css";

const sparks = [
  { top: "12%", left: "8%", delay: "0s", size: "sparkSm" as const },
  { top: "22%", left: "92%", delay: "1.1s", size: "sparkMd" as const },
  { top: "58%", left: "4%", delay: "2.4s", size: "sparkSm" as const },
  { top: "68%", left: "88%", delay: "0.6s", size: "sparkSm" as const },
  { top: "88%", left: "14%", delay: "1.8s", size: "sparkMd" as const },
  { top: "40%", left: "50%", delay: "3s", size: "sparkSm" as const },
];

/**
 * Ambient background layer for the post-hero shell. All motion here is
 * transform/opacity driven (see sections.module.css) so it stays GPU
 * composited and doesn't cost anything on scroll — subtle enough to feel
 * alive without pulling focus from the content in front of it.
 */
export function SectionBackground() {
  return (
    <div className={styles.ambient} aria-hidden>
      <div className={styles.ambientGrid} />
      <div className={styles.ambientMesh} />
      <div className={`${styles.orb} ${styles.orbA}`} />
      <div className={`${styles.orb} ${styles.orbB}`} />
      <div className={`${styles.orb} ${styles.orbC}`} />
      {sparks.map((s, i) => (
        <span
          key={i}
          className={`${styles.spark} ${styles[s.size]}`}
          style={{ top: s.top, left: s.left, animationDelay: s.delay }}
        >
          ✦
        </span>
      ))}
      <div className={styles.ambientNoise} />
    </div>
  );
}
