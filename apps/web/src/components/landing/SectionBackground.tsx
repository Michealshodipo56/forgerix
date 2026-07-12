import styles from "./sections.module.css";

/** Static atmospheric layer — no continuous animations (scroll-friendly). */
export function SectionBackground() {
  return (
    <div className={styles.ambient} aria-hidden>
      <div className={styles.ambientMesh} />
      <div className={styles.ambientGrid} />
      <div className={`${styles.orb} ${styles.orbA}`} />
      <div className={`${styles.orb} ${styles.orbB}`} />
    </div>
  );
}
