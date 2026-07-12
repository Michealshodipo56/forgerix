"use client";

import { useEffect, useRef } from "react";

import styles from "./landing.module.css";

export function CustomCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;

    // Skip custom cursor on touch / coarse pointers — saves work + avoids lag
    if (window.matchMedia("(pointer: coarse)").matches) {
      cursor.style.display = "none";
      return;
    }

    let x = 0;
    let y = 0;
    let raf = 0;
    let dirty = false;

    const flush = () => {
      cursor.style.transform = `translate3d(${x}px, ${y}px, 0) translate(-50%, -50%)`;
      raf = 0;
      dirty = false;
    };

    const onMove = (e: MouseEvent) => {
      x = e.clientX;
      y = e.clientY;
      if (!dirty) {
        dirty = true;
        raf = requestAnimationFrame(flush);
      }
    };

    const interactiveSelector = "a, button, [data-cursor-hover]";

    const onEnter = () => cursor.classList.add(styles.cursorActive);
    const onLeave = () => cursor.classList.remove(styles.cursorActive);

    document.addEventListener("mousemove", onMove, { passive: true });

    const nodes = document.querySelectorAll(interactiveSelector);
    nodes.forEach((el) => {
      el.addEventListener("mouseenter", onEnter);
      el.addEventListener("mouseleave", onLeave);
    });

    return () => {
      document.removeEventListener("mousemove", onMove);
      cancelAnimationFrame(raf);
      nodes.forEach((el) => {
        el.removeEventListener("mouseenter", onEnter);
        el.removeEventListener("mouseleave", onLeave);
      });
    };
  }, []);

  return <div ref={cursorRef} className={styles.cursor} aria-hidden />;
}
