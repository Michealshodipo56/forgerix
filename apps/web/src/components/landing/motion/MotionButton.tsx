"use client";

import {
  useRef,
  useCallback,
  type ReactNode,
  type MouseEvent,
  type CSSProperties,
} from "react";
import { useMotion } from "./MotionProvider";
import motion from "./motion.module.css";

type MotionButtonProps = {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
  href?: string;
  style?: CSSProperties;
  glow?: boolean;
};

export function MotionButton({
  children,
  className = "",
  onClick,
  href,
  style,
  glow = true,
}: MotionButtonProps) {
  const ref = useRef<HTMLAnchorElement & HTMLButtonElement>(null);
  const { reducedMotion } = useMotion();

  const handleRipple = useCallback(
    (e: MouseEvent<HTMLElement>) => {
      if (reducedMotion || !ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const ripple = document.createElement("span");
      ripple.className = motion.ripple ?? "";
      const size = Math.max(rect.width, rect.height);
      ripple.style.width = `${size}px`;
      ripple.style.height = `${size}px`;
      ripple.style.left = `${e.clientX - rect.left - size / 2}px`;
      ripple.style.top = `${e.clientY - rect.top - size / 2}px`;
      ref.current.appendChild(ripple);
      ripple.addEventListener("animationend", () => ripple.remove());
    },
    [reducedMotion],
  );

  const classes = `${motion.motionBtn} ${glow ? motion.motionBtnGlow : ""} ${className}`;

  if (href) {
    return (
      <a
        ref={ref as React.RefObject<HTMLAnchorElement>}
        href={href}
        className={classes}
        style={style}
        onClick={(e) => {
          handleRipple(e);
          onClick?.();
        }}
      >
        {children}
      </a>
    );
  }

  return (
    <button
      ref={ref as React.RefObject<HTMLButtonElement>}
      type="button"
      className={classes}
      style={style}
      onClick={(e) => {
        handleRipple(e);
        onClick?.();
      }}
    >
      {children}
    </button>
  );
}
