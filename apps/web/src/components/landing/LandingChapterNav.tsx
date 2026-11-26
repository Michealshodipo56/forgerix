"use client";

import { m, useReducedMotion, useScroll } from "framer-motion";
import { useEffect, useState } from "react";

import s from "./narrative.module.css";

const chapters = [
  { id: "platform", label: "The idea" },
  { id: "agents", label: "The pipeline" },
  { id: "product", label: "The blueprint" },
  { id: "features", label: "Your workflow" },
  { id: "pricing", label: "Plans" },
  { id: "faq", label: "Answers" },
];

export function LandingChapterNav() {
  const [active, setActive] = useState("platform");
  const { scrollYProgress } = useScroll();
  const reduced = useReducedMotion();

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) setActive(entry.target.id);
        }
      },
      { rootMargin: "-15% 0px -45% 0px", threshold: 0 },
    );
    for (const { id } of chapters) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    return () => observer.disconnect();
  }, []);

  return (
    <nav className={s.chapterNav} aria-label="Product story chapters">
      <span className={s.chapterBrand}>
        THE FORGE <span aria-hidden="true">✦</span>
      </span>
      <div>
        {chapters.map((chapter, index) => (
          <a
            key={chapter.id}
            href={`#${chapter.id}`}
            aria-current={active === chapter.id ? "step" : undefined}
            onClick={(event) => {
              event.preventDefault();
              document.getElementById(chapter.id)?.scrollIntoView({
                behavior: reduced ? "auto" : "smooth",
                block: "start",
              });
              setActive(chapter.id);
            }}
          >
            <span>0{index + 1}</span>
            {chapter.label}
          </a>
        ))}
      </div>
      <m.span
        className={s.chapterProgress}
        style={{ scaleX: scrollYProgress }}
        aria-hidden="true"
      />
    </nav>
  );
}
