"use client";

import { useEffect, useRef } from "react";

import styles from "./landing.module.css";

export function CustomCursor() {
  const cursorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const cursor = cursorRef.current;
    if (!cursor) return;

    const onMove = (e: MouseEvent) => {
      cursor.style.left = `${e.clientX}px`;
      cursor.style.top = `${e.clientY}px`;
    };

    const interactiveSelector =
      "a, button, [data-cursor-hover]";

    const onEnter = () => {
      cursor.style.width = "24px";
      cursor.style.height = "24px";
      cursor.style.background = "rgba(91, 66, 243, 0.08)";
      cursor.style.borderColor = "#5B42F3";
    };

    const onLeave = () => {
      cursor.style.width = "10px";
      cursor.style.height = "10px";
      cursor.style.background = "transparent";
      cursor.style.borderColor = "rgba(0,0,0,0.2)";
    };

    document.addEventListener("mousemove", onMove);

    const bindInteractive = () => {
      document.querySelectorAll(interactiveSelector).forEach((el) => {
        el.addEventListener("mouseenter", onEnter);
        el.addEventListener("mouseleave", onLeave);
      });
    };

    bindInteractive();

    return () => {
      document.removeEventListener("mousemove", onMove);
      document.querySelectorAll(interactiveSelector).forEach((el) => {
        el.removeEventListener("mouseenter", onEnter);
        el.removeEventListener("mouseleave", onLeave);
      });
    };
  }, []);

  return <div ref={cursorRef} className={styles.cursor} aria-hidden />;
}
