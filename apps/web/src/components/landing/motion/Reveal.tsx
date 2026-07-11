"use client";

import { useEffect, useRef, useState, type ReactNode, type CSSProperties } from "react";
import { useMotion } from "./MotionProvider";
import motion from "./motion.module.css";

type RevealVariant = "up" | "fade" | "left" | "right";

type RevealProps = {
  children: ReactNode;
  className?: string;
  delay?: number;
  variant?: RevealVariant;
  style?: CSSProperties;
  as?: "div" | "section" | "article";
  inline?: boolean;
};

const variantClass: Record<RevealVariant, string> = {
  up: motion.reveal ?? "",
  fade: `${motion.reveal ?? ""} ${motion.revealFade ?? ""}`,
  left: `${motion.reveal ?? ""} ${motion.revealLeft ?? ""}`,
  right: `${motion.reveal ?? ""} ${motion.revealRight ?? ""}`,
};

export function Reveal({
  children,
  className = "",
  delay = 0,
  variant = "up",
  style,
  as: Tag = "div",
  inline = false,
}: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const { reducedMotion } = useMotion();

  useEffect(() => {
    if (reducedMotion) {
      setVisible(true);
      return;
    }

    const el = ref.current;
    if (!el) return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [reducedMotion]);

  return (
    <Tag
      ref={ref as React.RefObject<HTMLDivElement>}
      className={`${variantClass[variant]} ${visible ? motion.revealVisible : ""} ${className}`}
      style={{
        ...style,
        transitionDelay: `${delay}ms`,
        ...(inline ? { display: "contents" } : {}),
      }}
    >
      {children}
    </Tag>
  );
}
