"use client";

import { useEffect, useRef, useState } from "react";

interface Options {
  /** Fraction of the element visible before triggering. */
  threshold?: number;
  /** Only fire once, then stop observing. */
  once?: boolean;
  rootMargin?: string;
}

/**
 * Lightweight scroll-visibility hook used to trigger draw-in / stagger
 * animations only when an element enters the viewport.
 */
export function useInView<T extends HTMLElement = HTMLDivElement>({
  threshold = 0.25,
  once = true,
  rootMargin = "0px 0px -8% 0px",
}: Options = {}) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setInView(true);
          if (once) observer.disconnect();
        } else if (!once) {
          setInView(false);
        }
      },
      { threshold, rootMargin },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, once, rootMargin]);

  return { ref, inView };
}
