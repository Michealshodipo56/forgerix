"use client";

import { useEffect, useRef } from "react";

import styles from "./landing.module.css";

/** Subtle cursor glow confined to the hero visual — hero only, rAF-throttled */
export function HeroSpotlight() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    if (window.matchMedia("(pointer: coarse)").matches) return;

    const hero = el.closest<HTMLElement>(`.${styles.hero}`);
    if (!hero) return;

    let raf = 0;
    let x = 50;
    let y = 50;

    const paint = () => {
      el.style.setProperty("--spot-x", `${x}%`);
      el.style.setProperty("--spot-y", `${y}%`);
      raf = 0;
    };

    const onMove = (e: MouseEvent) => {
      const rect = hero.getBoundingClientRect();
      x = ((e.clientX - rect.left) / rect.width) * 100;
      y = ((e.clientY - rect.top) / rect.height) * 100;
      if (!raf) raf = requestAnimationFrame(paint);
    };

    hero.addEventListener("mousemove", onMove, { passive: true });
    return () => {
      hero.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf);
    };
  }, []);

  return <div ref={ref} className={styles.heroSpotlight} aria-hidden />;
}
