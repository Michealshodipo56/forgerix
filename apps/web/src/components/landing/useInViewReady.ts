"use client";

import { useEffect, useRef, useState } from "react";

/**
 * Tracks whether an element has scrolled into view (once), so entrance
 * animations can be gated behind real scroll position rather than firing on
 * mount. Falls back to "ready immediately" if IntersectionObserver isn't
 * available.
 */
export function useInViewReady<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === "undefined") {
      setReady(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setReady(true);
          observer.disconnect();
        }
      },
      { threshold: 0.3, rootMargin: "0px 0px -60px 0px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  return { ref, ready };
}
