"use client";

import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { Users, TestTube, Code2, Box, ChevronRight } from "lucide-react";
import { useEffect, useState } from "react";

import { AppEntryLink as Link } from "./AppEntryLink";
import { HeroSpotlight } from "./HeroSpotlight";
import styles from "./landing.module.css";

const ROTATING_WORDS = [
  "PIPELINES",
  "BLUEPRINTS",
  "ARCHITECTURE",
  "WORKFLOWS",
  "SYSTEMS",
];

// Reserves enough width for the widest word up front so shorter/longer words
// swapping in don't resize the container and shove the rest of the layout
// (the hero card stack on the right) around as they rotate.
const LONGEST_ROTATING_WORD = ROTATING_WORDS.reduce((longest, word) =>
  word.length > longest.length ? word : longest,
);

const capabilityCards = [
  {
    title: "AI AGENTS PIPELINE",
    desc: "11+ AI assistants working alongside you",
    icon: Users,
  },
  {
    title: "TESTING STRATEGY",
    desc: "Unit, integration & E2E coverage",
    icon: TestTube,
  },
  {
    title: "TECH DOCS",
    desc: "Engineering notes, handover & more",
    icon: Code2,
  },
  {
    title: "FRONTEND BLUEPRINT",
    desc: "UI structure & component map",
    icon: Box,
  },
];

export function LandingHero() {
  const [headlineWordIndex, setHeadlineWordIndex] = useState(0);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (shouldReduceMotion) return;

    const interval = setInterval(() => {
      setHeadlineWordIndex((prev) => (prev + 1) % ROTATING_WORDS.length);
    }, 2800);

    return () => clearInterval(interval);
  }, [shouldReduceMotion]);

  return (
    <section className={styles.hero}>
      <div className={styles.heroLeft}>
        <div className={styles.creativityBadge}>
          <span>✦ WHERE IDEAS MEET ENGINEERING</span> <ChevronRight size={10} />
        </div>

        <h1 className={styles.heroHeading}>
          <span className={styles.heroLine}>Forging</span>
          <span className={`${styles.heroLine} ${styles.purpleText}`}>Digital</span>
          <span className={`${styles.heroLine} ${styles.heroLineFlex}`}>
            <span className={styles.titleStar}>✦</span>
            <span className={styles.wordRotateContainer}>
              <span className={styles.wordRotateSizer} aria-hidden="true">
                {LONGEST_ROTATING_WORD}
              </span>
              <AnimatePresence mode="popLayout" initial={false}>
                <m.span
                  key={ROTATING_WORDS[headlineWordIndex]}
                  className={styles.wordRotateItem}
                  initial={{ y: "100%", opacity: 0 }}
                  animate={{ y: "0%", opacity: 1 }}
                  exit={{ y: "-100%", opacity: 0 }}
                  transition={{
                    duration: 0.35,
                    ease: [0.22, 1, 0.36, 1],
                  }}
                >
                  {ROTATING_WORDS[headlineWordIndex]}
                </m.span>
              </AnimatePresence>
            </span>
          </span>
        </h1>

        <p className={styles.heroSubText}>
          PromptForge is an AI-powered project planner that turns your idea into PRDs, architecture, database schemas, API specs, and cursor-ready prompts — in minutes.
        </p>

        <div className={styles.ctaGroup}>
          <Link href="/register" className={styles.btnHeroPrimary}>
            <div className={styles.btnHeroPrimaryContent}>
              <span className={styles.btnHeroPrimaryTitle}>✦ Start Free</span>
              <span className={styles.btnHeroPrimarySub}>No credit card required</span>
            </div>
          </Link>
          <Link href="/login" className={styles.btnHeroSecondary}>
            Sign In <span className={styles.btnSecondaryArrow}>↗</span>
          </Link>
        </div>

        <div className={styles.heroPortrait} aria-hidden="true" />
      </div>

      <div className={styles.heroRight}>
        <HeroSpotlight />
      </div>

      {/* Positioned independently of .heroLeft/.heroRight on purpose: it must
          never move when the rotating headline word changes width. */}
      <div className={styles.heroGlassCardStack}>
        {capabilityCards.map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.title} className={styles.refGlassCard} data-cursor-hover>
              <div className={styles.refGlassIconBox}>
                <Icon size={16} />
              </div>
              <div className={styles.refGlassTextWrap}>
                <div className={styles.refGlassTitle}>{card.title}</div>
                <div className={styles.refGlassDesc}>{card.desc}</div>
              </div>
              <ChevronRight size={14} className={styles.refGlassArrow} />
            </div>
          );
        })}
      </div>
    </section>
  );
}
