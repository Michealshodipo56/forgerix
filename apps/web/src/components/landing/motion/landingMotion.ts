import type { Variants, Transition } from "framer-motion";

/** Shared easing — matches landing CSS cubic-bezier */
export const landingEase = [0.22, 1, 0.36, 1] as const;

export const landingTransition: Transition = {
  duration: 0.48,
  ease: landingEase,
};

/** Trigger slightly before section enters viewport to avoid blank flash */
export const landingViewport = {
  once: true,
  amount: 0.12,
  margin: "0px 0px -40px 0px",
} as const;

export const revealVariants: Record<
  "up" | "left" | "right" | "scale" | "fade",
  Variants
> = {
  up: {
    hidden: { opacity: 0, y: 14 },
    visible: { opacity: 1, y: 0 },
  },
  left: {
    hidden: { opacity: 0, x: -18 },
    visible: { opacity: 1, x: 0 },
  },
  right: {
    hidden: { opacity: 0, x: 18 },
    visible: { opacity: 1, x: 0 },
  },
  scale: {
    hidden: { opacity: 0, scale: 0.98 },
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
      staggerChildren: 0.065,
      delayChildren: 0.04,
    },
  },
};

export const staggerItemVariants: Variants = {
  hidden: { opacity: 0, y: 12 },
  visible: {
    opacity: 1,
    y: 0,
    transition: landingTransition,
  },
};
