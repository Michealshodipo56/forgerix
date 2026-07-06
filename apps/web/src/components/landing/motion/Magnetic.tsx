"use client";

import {
  useRef,
  useCallback,
  type ReactNode,
  type MouseEvent,
  type CSSProperties,
} from "react";
import { useMotion } from "./MotionProvider";

type MagneticProps = {
  children: ReactNode;
  className?: string;
  strength?: number;
  style?: CSSProperties;
};

export function Magnetic({
  children,
  className = "",
  strength = 0.35,
  style,
}: MagneticProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { reducedMotion } = useMotion();

  const onMove = useCallback(
    (e: MouseEvent<HTMLDivElement>) => {
      if (reducedMotion || !ref.current) return;
      const rect = ref.current.getBoundingClientRect();
      const x = e.clientX - rect.left - rect.width / 2;
      const y = e.clientY - rect.top - rect.height / 2;
      ref.current.style.transform = `translate3d(${x * strength}px, ${y * strength}px, 0)`;
    },
    [reducedMotion, strength],
  );

  const onLeave = useCallback(() => {
    if (!ref.current) return;
    ref.current.style.transform = "translate3d(0, 0, 0)";
  }, []);

  return (
    <div
      ref={ref}
      className={className}
      style={{ ...style, transition: "transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)" }}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
    >
      {children}
    </div>
  );
}
