"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import styles from "./sections.module.css";

type RevealVariant = "up" | "left" | "right" | "scale" | "fade";

interface RevealProps {
  children: ReactNode;
  delay?: number;
  variant?: RevealVariant;
  className?: string;
  /** Keeps parent CSS grid intact when wrapping grid children */
  gridChild?: boolean;
}

export function Reveal({
  children,
  delay = 0,
  variant = "up",
  className = "",
  gridChild = false,
}: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -5% 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      ref={ref}
      data-variant={variant}
      className={`${styles.reveal} ${visible ? styles.revealVisible : ""} ${gridChild ? styles.revealGridChild : ""} ${className}`}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </div>
  );
}
