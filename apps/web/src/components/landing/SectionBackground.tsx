"use client";

import { useEffect, useRef } from "react";

import { Particles } from "./Particles";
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
 *
 * The three orbs each get a slow, bounded scroll-linked parallax offset
 * (on top of their own local drift keyframe) for a sense of depth as the
 * page scrolls, on top of the drifting particle field below.
 */
export function SectionBackground() {
  const orbARef = useRef<HTMLDivElement>(null);
  const orbBRef = useRef<HTMLDivElement>(null);
  const orbCRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;
    const update = () => {
      const y = window.scrollY;
      if (orbARef.current) {
        orbARef.current.style.transform = `translate3d(0, ${Math.sin(y / 1400) * 40}px, 0)`;
      }
      if (orbBRef.current) {
        orbBRef.current.style.transform = `translate3d(0, ${Math.cos(y / 1100) * 34}px, 0)`;
      }
      if (orbCRef.current) {
        orbCRef.current.style.transform = `translate3d(0, ${Math.sin(y / 1700 + 1) * 46}px, 0)`;
      }
      raf = 0;
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div className={styles.ambient} aria-hidden>
      <div className={styles.ambientGrid} />
      <div className={styles.ambientMesh} />
      <div ref={orbARef} className={styles.orbParallax}>
        <div className={`${styles.orb} ${styles.orbA}`} />
      </div>
      <div ref={orbBRef} className={styles.orbParallax}>
        <div className={`${styles.orb} ${styles.orbB}`} />
      </div>
      <div ref={orbCRef} className={styles.orbParallax}>
        <div className={`${styles.orb} ${styles.orbC}`} />
      </div>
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
      <Particles />
    </div>
  );
}
