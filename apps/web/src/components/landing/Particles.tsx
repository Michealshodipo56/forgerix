"use client";

import { useEffect, useRef } from "react";

import styles from "./sections.module.css";

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  o: number;
  white: boolean;
}

/**
 * Ambient particle field for the post-hero shell.
 *
 * The canvas is sized to the viewport (not the full page height) to keep the
 * backing store small, then a scroll-driven transform keeps it visually
 * pinned within the shell's bounds as the user scrolls — the same effect as
 * `position: sticky`, but computed manually so it isn't affected by the
 * `overflow`/`contain` on ancestor elements used elsewhere in this layer.
 */
export function Particles() {
  const wrapperRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const wrapper = wrapperRef.current;
    const canvas = canvasRef.current;
    const ambient = wrapper?.parentElement ?? null;
    if (!wrapper || !canvas || !ambient) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    let width = 0;
    let height = 0;
    let particles: Particle[] = [];
    let raf = 0;
    let scrollRaf = 0;
    let docVisible = true;

    function seedParticles() {
      const area = width * height;
      const count = Math.max(22, Math.min(52, Math.round(area / 24000)));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.14,
        vy: (Math.random() - 0.5) * 0.1 - 0.015,
        r: Math.random() * 1.4 + 0.6,
        o: Math.random() * 0.28 + 0.1,
        white: Math.random() > 0.8,
      }));
    }

    function resize() {
      const rect = wrapper.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      seedParticles();
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -8) p.x = width + 8;
        if (p.x > width + 8) p.x = -8;
        if (p.y < -8) p.y = height + 8;
        if (p.y > height + 8) p.y = -8;
      }

      ctx.lineWidth = 1;
      for (let i = 0; i < particles.length; i++) {
        const a = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const b = particles[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < 110) {
            ctx.strokeStyle = `rgba(91, 66, 243, ${0.1 * (1 - dist / 110)})`;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.stroke();
          }
        }
      }

      for (const p of particles) {
        ctx.beginPath();
        ctx.fillStyle = p.white
          ? `rgba(255, 255, 255, ${p.o})`
          : `rgba(91, 66, 243, ${p.o})`;
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function loop() {
      if (docVisible) draw();
      raf = requestAnimationFrame(loop);
    }

    function updateOffset() {
      const rect = ambient.getBoundingClientRect();
      const viewportH = window.innerHeight;
      const scrolledPast = Math.max(0, -rect.top);
      const maxOffset = Math.max(0, rect.height - viewportH);
      const offset = Math.min(scrolledPast, maxOffset);
      wrapper.style.transform = `translate3d(0, ${offset}px, 0)`;
      scrollRaf = 0;
    }

    function onScroll() {
      if (!scrollRaf) scrollRaf = requestAnimationFrame(updateOffset);
    }

    function onVisibilityChange() {
      docVisible = document.visibilityState === "visible";
    }

    resize();
    updateOffset();
    raf = requestAnimationFrame(loop);

    const ro = new ResizeObserver(() => resize());
    ro.observe(wrapper);

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll, { passive: true });
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      cancelAnimationFrame(raf);
      cancelAnimationFrame(scrollRaf);
      ro.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  return (
    <div ref={wrapperRef} className={styles.particleLayer}>
      <canvas ref={canvasRef} className={styles.particleCanvas} />
    </div>
  );
}
