"use client";

import { m, useReducedMotion, type HTMLMotionProps } from "framer-motion";
import type { ReactNode } from "react";

import {
  landingViewport,
  staggerContainerVariants,
  staggerItemVariants,
} from "./motion/landingMotion";

interface RevealStaggerProps extends Omit<HTMLMotionProps<"div">, "children"> {
  children: ReactNode;
  className?: string;
  /** Seconds between each child */
  stagger?: number;
}

/** Container that staggers direct `RevealItem` children on first viewport entry */
export function RevealStagger({
  children,
  className = "",
  stagger = 0.065,
  ...rest
}: RevealStaggerProps) {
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
      variants={{
        ...staggerContainerVariants,
        visible: {
          transition: {
            staggerChildren: stagger,
            delayChildren: 0.04,
          },
        },
      }}
      {...rest}
    >
      {children}
    </m.div>
  );
}

interface RevealItemProps extends Omit<HTMLMotionProps<"div">, "children"> {
  children: ReactNode;
  className?: string;
}

export function RevealItem({
  children,
  className = "",
  ...rest
}: RevealItemProps) {
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <m.div className={className} variants={staggerItemVariants} {...rest}>
      {children}
    </m.div>
  );
}
