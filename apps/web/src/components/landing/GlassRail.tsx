import Image from "next/image";
import styles from "./landing.module.css";

export function GlassRail() {
  return (
    <aside className={styles.glassRail} aria-label="Site sidebar">
      <div className={styles.railTop}>
        <Image
          src="/logo.webp"
          alt="PromptForge Logo"
          width={36}
          height={36}
          className={styles.railLogo}
          priority
        />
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
