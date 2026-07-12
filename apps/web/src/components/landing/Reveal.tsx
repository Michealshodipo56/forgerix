"use client";

import { m, useReducedMotion, type HTMLMotionProps } from "framer-motion";
import type { ReactNode } from "react";

import {
  landingTransition,
  landingViewport,
  revealVariants,
} from "./motion/landingMotion";

type RevealVariant = keyof typeof revealVariants;

interface RevealProps extends Omit<HTMLMotionProps<"div">, "children"> {
  children: ReactNode;
  delay?: number;
  variant?: RevealVariant;
  className?: string;
}

export function Reveal({
  children,
  delay = 0,
  variant = "up",
  className = "",
  ...rest
}: RevealProps) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <m.div
      className={className}
      initial="hidden"
      whileInView="visible"
      viewport={landingViewport}
      variants={revealVariants[variant]}
      transition={{ ...landingTransition, delay: delay / 1000 }}
      {...rest}
    >
      {children}
    </m.div>
  );
}
