"use client";

import { useEffect, useRef } from "react";
import motion from "./motion.module.css";

type AmbientBackgroundProps = {
  paused: boolean;
  reducedMotion: boolean;
};

export function AmbientBackground({
  paused,
  reducedMotion,
}: AmbientBackgroundProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rafRef = useRef<number>();

  useEffect(() => {
    if (reducedMotion) return;

    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let width = 0;
    let height = 0;

    const particles = Array.from({ length: 48 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.2 + 0.3,
      speed: Math.random() * 0.00015 + 0.00005,
      phase: Math.random() * Math.PI * 2,
    }));

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    };

    resize();
    window.addEventListener("resize", resize, { passive: true });

    const draw = (time: number) => {
      if (!paused) {
        ctx.clearRect(0, 0, width, height);
        for (const p of particles) {
          const y =
            ((p.y + Math.sin(time * p.speed + p.phase) * 0.02) % 1) * height;
          const x = p.x * width;
          ctx.beginPath();
          ctx.arc(x, y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(0, 210, 255, ${0.15 + Math.sin(time * 0.001 + p.phase) * 0.08})`;
          ctx.fill();
        }
      }
      rafRef.current = requestAnimationFrame(draw);
    };

    rafRef.current = requestAnimationFrame(draw);

    return () => {
      window.removeEventListener("resize", resize);
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [paused, reducedMotion]);

  if (reducedMotion) return null;

  return (
    <div className={motion.ambient} aria-hidden="true">
      <div className={`${motion.aurora} ${motion.aurora1}`} />
      <div className={`${motion.aurora} ${motion.aurora2}`} />
      <div className={`${motion.aurora} ${motion.aurora3}`} />
      <div className={motion.lightRay} />
      <div className={motion.lightRay} />
      <div className={motion.lightRay} />
      <div className={motion.noise} />
      <canvas ref={canvasRef} className={motion.particleCanvas} />
    </div>
  );
}
