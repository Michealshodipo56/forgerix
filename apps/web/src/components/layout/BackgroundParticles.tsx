"use client";

import React, { useEffect, useRef } from "react";

export function BackgroundParticles() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let animationFrameId: number;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    // Responsive particle count - reduced for better performance
    const getParticleCount = () => {
      if (width < 768) return 20;   // Reduced from 40
      if (width < 1200) return 35;  // Reduced from 70
      return 50;                    // Reduced from 110
    };

    let particleCount = getParticleCount();
    interface Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      radius: number;
      color: string;
      alpha: number;
      alphaSpeed: number;
    }

    let particles: Particle[] = [];

    const colors = [
      "rgba(91, 66, 243, ",   // Purple
      "rgba(108, 92, 231, ",  // Indigo
      "rgba(124, 58, 237, ",  // Violet
      "rgba(255, 255, 255, ", // Light highlights
    ];

    const createParticles = () => {
      particles = [];
      for (let i = 0; i < particleCount; i++) {
        particles.push({
          x: Math.random() * width,
          y: Math.random() * height,
          vx: (Math.random() - 0.5) * 0.35,
          vy: (Math.random() - 0.5) * 0.35,
          radius: Math.random() * 1.8 + 0.8,
          color: colors[Math.floor(Math.random() * colors.length)],
          alpha: Math.random() * 0.5 + 0.1,
          alphaSpeed: (Math.random() - 0.5) * 0.004,
        });
      }
    };

    createParticles();

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
      particleCount = getParticleCount();
      createParticles();
    };

    window.addEventListener("resize", handleResize);

    const animate = () => {
      ctx.clearRect(0, 0, width, height);

      // Draw lines between close particles (glowing constellation effect)
      const maxDistance = 100; // Reduced from 110 for fewer line calculations
      for (let i = 0; i < particles.length; i++) {
        const p1 = particles[i];
        // Limit connections per particle for performance
        let connectionCount = 0;
        const maxConnections = 3;
        
        for (let j = i + 1; j < particles.length && connectionCount < maxConnections; j++) {
          const p2 = particles[j];
          const dx = p1.x - p2.x;
          const dy = p1.y - p2.y;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < maxDistance) {
            const alphaValue = (1 - dist / maxDistance) * 0.12 * Math.min(p1.alpha, p2.alpha);
            ctx.beginPath();
            ctx.strokeStyle = `rgba(108, 92, 231, ${alphaValue})`;
            ctx.lineWidth = 0.6;
            ctx.moveTo(p1.x, p1.y);
            ctx.lineTo(p2.x, p2.y);
            ctx.stroke();
            connectionCount++;
          }
        }
      }

      // Draw and update particles
      particles.forEach((p) => {
        // Draw particle glow
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
        ctx.fillStyle = p.color + p.alpha + ")";
        ctx.fill();

        // Increment position
        p.x += p.vx;
        p.y += p.vy;

        // Change opacity slowly
        p.alpha += p.alphaSpeed;
        if (p.alpha <= 0.08 || p.alpha >= 0.7) {
          p.alphaSpeed = -p.alphaSpeed;
        }

        // Screen boundary loops
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;
        if (p.y < -10) p.y = height + 10;
        if (p.y > height + 10) p.y = -10;
      });

      animationFrameId = requestAnimationFrame(animate);
    };

    animate();

    return () => {
      window.removeEventListener("resize", handleResize);
      cancelAnimationFrame(animationFrameId);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      style={{
        position: "fixed",
        inset: 0,
        width: "100vw",
        height: "100vh",
        zIndex: 0,
        pointerEvents: "none",
        opacity: 0.85,
      }}
    />
  );
}
