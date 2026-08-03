"use client";

import {
  AnimatePresence,
  LazyMotion,
  domAnimation,
  m,
  useReducedMotion,
  type Transition,
  type Variants,
} from "framer-motion";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

const ease = [0.22, 1, 0.36, 1] as const;

const transition: Transition = {
  duration: 0.15, // Reduced from 0.34s for faster transitions
  ease,
};

const pageVariants: Record<"default" | "auth" | "dashboard", Variants> = {
  default: {
    initial: { opacity: 0, y: 14 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -10 },
  },
  auth: {
    initial: { opacity: 0, x: 18 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -14 },
  },
  dashboard: {
    initial: { opacity: 0, y: 12 },
    animate: { opacity: 1, y: 0 },
    exit: { opacity: 0, y: -8 },
  },
};

export type PageTransitionVariant = keyof typeof pageVariants;

interface PageTransitionProps {
  children: ReactNode;
  variant?: PageTransitionVariant;
  className?: string;
}

export function PageTransition({
  children,
  variant = "default",
  className,
}: PageTransitionProps) {
  const pathname = usePathname();
  const reduced = useReducedMotion();

  if (reduced) {
    return <div className={className}>{children}</div>;
  }

  return (
    <LazyMotion features={domAnimation}>
      <AnimatePresence mode="sync" initial={false}>
        <m.div
          key={pathname}
          className={className}
          initial="initial"
          animate="animate"
          exit="exit"
          variants={pageVariants[variant]}
          transition={transition}
        >
          {children}
        </m.div>
      </AnimatePresence>
    </LazyMotion>
  );
}
