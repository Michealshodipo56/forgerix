"use client";

import { useEffect, useRef, useState } from "react";
import { useMotion } from "./MotionProvider";
import motion from "./motion.module.css";

type AnimatedCounterProps = {
  value: string;
  className?: string;
};

function parseValue(raw: string): { num: number; suffix: string; decimals: number } {
  const match = raw.match(/^([\d.]+)(.*)$/);
  if (!match) return { num: 0, suffix: raw, decimals: 0 };
  const numStr = match[1] ?? "0";
  const decimals = numStr.includes(".") ? (numStr.split(".")[1]?.length ?? 0) : 0;
  return { num: parseFloat(numStr), suffix: match[2] ?? "", decimals };
}

export function AnimatedCounter({ value, className = "" }: AnimatedCounterProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const [display, setDisplay] = useState(value);
  const { reducedMotion } = useMotion();
  const parsed = parseValue(value);

  useEffect(() => {
    if (reducedMotion) {
      setDisplay(value);
      return;
    }

    const el = ref.current;
    if (!el) return;

    let raf = 0;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        observer.disconnect();

        const duration = 1400;
        const start = performance.now();

        const tick = (now: number) => {
          const t = Math.min((now - start) / duration, 1);
          const eased = 1 - Math.pow(1 - t, 3);
          const current = parsed.num * eased;
          setDisplay(
            `${current.toFixed(parsed.decimals)}${parsed.suffix}`,
          );
          if (t < 1) raf = requestAnimationFrame(tick);
        };

        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.5 },
    );

    observer.observe(el);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [value, reducedMotion, parsed.num, parsed.suffix, parsed.decimals]);

  return (
    <span ref={ref} className={`${motion.statCount} ${className}`}>
      {display}
    </span>
  );
}
