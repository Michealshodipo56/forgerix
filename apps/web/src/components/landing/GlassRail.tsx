import Link from "next/link";
import styles from "./landing.module.css";

export function GlassRail() {
  return (
    <aside className={styles.glassRail} aria-label="Site sidebar">
      <div className={styles.railTop}>
        <Link href="/" aria-label="PromptForge Home">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/landing/logo.webp"
            alt="PromptForge Logo"
            width={44}
            height={44}
            className={styles.railLogo}
          />
        </Link>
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
