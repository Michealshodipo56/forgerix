import styles from "./landing.module.css";

export function GlassRail() {
  return (
    <aside className={styles.glassRail} aria-label="Site sidebar">
      <div className={styles.avatarCard}>
        <div className={styles.avatarHeader}>
          <div className={styles.avatarImgBox} />
          <div className={styles.avatarInfoText}>
            <span className={styles.avatarName}>PROMPTFORGE</span>
            <span className={styles.avatarSubtext}>
              AI PROJECT
              <br />
              BLUEPRINT ENGINE
            </span>
          </div>
        </div>
        <div className={styles.avatarDots}>
          <span className={`${styles.avatarDot} ${styles.avatarDotActive}`} />
          <span className={styles.avatarDot} />
          <span className={styles.avatarDot} />
        </div>
      </div>

      <div className={styles.verticalCopyright}>
        © 2026 PROMPTFORGE. ALL RIGHTS RESERVED.
      </div>

      <div className={styles.railBottom}>
        <div className={styles.railGlobe}>⊕</div>
        <div className={styles.railText}>BUILT FOR DEVELOPERS</div>
        <div className={styles.railBars}>
          {Array.from({ length: 5 }).map((_, i) => (
            <span key={i} className={styles.railBar} />
          ))}
        </div>
      </div>
    </aside>
  );
}
