"use client";

import { useEffect, useState } from "react";

import styles from "./landing.module.css";

/**
 * Branded intro loader. Counts a progress meter to 100, then lifts away as a
 * curtain to reveal the page. Locks scroll while active and skips instantly
 * under reduced-motion.
 */
export function LandingLoader() {
  const [progress, setProgress] = useState(0);
  const [leaving, setLeaving] = useState(false);
  const [gone, setGone] = useState(false);

  useEffect(() => {
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setGone(true);
      return;
    }

    document.body.style.overflow = "hidden";
    const DURATION = 1500;
    let raf = 0;
    let startTs = 0;
    let exitTimer: ReturnType<typeof setTimeout>;

    const tick = (ts: number) => {
      if (!startTs) startTs = ts;
      const t = Math.min(1, (ts - startTs) / DURATION);
      const eased = 1 - Math.pow(1 - t, 3);
      setProgress(Math.round(eased * 100));
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setLeaving(true);
        exitTimer = setTimeout(() => {
          setGone(true);
          document.body.style.overflow = "";
        }, 900);
      }
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(exitTimer);
      document.body.style.overflow = "";
    };
  }, []);

  if (gone) return null;

  return (
    <div
      className={`${styles.loader} ${leaving ? styles.loaderLeaving : ""}`}
      aria-hidden
    >
      <div className={styles.loaderGrain} />
      <div className={styles.loaderInner}>
        <div className={styles.loaderMark}>
          <span className={styles.loaderMarkText}>
            PROMPTFORGE<span className={styles.logoMark}>®</span>
          </span>
          <span className={styles.loaderSheen} />
        </div>

        <div className={styles.loaderBarTrack}>
          <span
            className={styles.loaderBarFill}
            style={{ transform: `scaleX(${progress / 100})` }}
          />
        </div>

        <div className={styles.loaderMeta}>
          <span className={styles.loaderMetaLabel}>FORGING BLUEPRINTS</span>
          <span className={styles.loaderMetaNum}>
            {String(progress).padStart(3, "0")}%
          </span>
        </div>
      </div>

      <span className={`${styles.loaderSpark} ${styles.loaderSpark1}`}>✦</span>
      <span className={`${styles.loaderSpark} ${styles.loaderSpark2}`}>✦</span>
      <span className={`${styles.loaderSpark} ${styles.loaderSpark3}`}>✦</span>
    </div>
  );
}
