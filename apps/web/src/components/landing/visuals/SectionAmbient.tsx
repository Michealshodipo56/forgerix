import styles from "../landing.module.css";

interface SectionAmbientProps {
  variant?: "product" | "features" | "pricing" | "docs";
}

export function SectionAmbient({ variant = "product" }: SectionAmbientProps) {
  return (
    <div className={styles.showcaseAmbient} aria-hidden>
      <div className={`${styles.ambientGlow} ${styles[`ambientGlow${variant.charAt(0).toUpperCase()}${variant.slice(1)}`]}`} />
      <svg className={styles.ambientGuides} viewBox="0 0 1200 800" preserveAspectRatio="none">
        <path
          d="M0,420 C280,320 420,520 720,400 S1100,280 1200,360"
          className={styles.guideLine}
        />
        <path
          d="M0,180 C360,260 520,120 840,200 S1080,340 1200,280"
          className={styles.guideLine}
        />
        <path
          d="M120,0 C200,280 380,360 600,480 S980,620 1200,800"
          className={styles.guideLineFaint}
        />
      </svg>
      <span className={`${styles.ambientParticle} ${styles.ap1}`} />
      <span className={`${styles.ambientParticle} ${styles.ap2}`} />
      <span className={`${styles.ambientParticle} ${styles.ap3}`} />
    </div>
  );
}
