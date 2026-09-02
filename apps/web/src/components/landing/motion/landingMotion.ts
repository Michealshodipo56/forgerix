import type { Variants, Transition } from "framer-motion";

/** Shared easing — matches landing CSS cubic-bezier */
export const landingEase = [0.22, 1, 0.36, 1] as const;

export const landingTransition: Transition = {
  duration: 0.55,
  ease: landingEase,
};

/**
 * Trigger when element enters the viewport with a slight threshold
 * so the entrance animation is cleanly observed by the user.
 */
export const landingViewport = {
  once: true,
  amount: 0.15,
  margin: "0px 0px -40px 0px",
} as const;

export const revealVariants: Record<
  "up" | "left" | "right" | "scale" | "fade",
  Variants
> = {
  up: {
    hidden: { opacity: 0, y: 28 },
    visible: { opacity: 1, y: 0 },
  },
  left: {
    hidden: { opacity: 0, x: -32 },
    visible: { opacity: 1, x: 0 },
  },
  right: {
    hidden: { opacity: 0, x: 32 },
    visible: { opacity: 1, x: 0 },
  },
  scale: {
    hidden: { opacity: 0, scale: 0.95 },
    visible: { opacity: 1, scale: 1 },
  },
  fade: {
    hidden: { opacity: 0 },
    visible: { opacity: 1 },
  },
};

export const staggerContainerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.08,
      delayChildren: 0.05,
    },
  },
};

export const staggerItemVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: landingTransition,
  },
};
