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
    href: "#agents",
    desc: "11+ AI assistants working alongside you",
    icon: Users,
  },
  {
    title: "TESTING STRATEGY",
    href: "#features",
    desc: "Unit, integration & E2E coverage",
    icon: TestTube,
  },
  {
    title: "TECH DOCS",
    href: "#product",
    desc: "Engineering notes, handover & more",
    icon: Code2,
  },
  {
    title: "FRONTEND BLUEPRINT",
    href: "#product",
    desc: "UI structure & component map",
    icon: Box,
  },
];

export function LandingHero() {
  const [headlineWordIndex, setHeadlineWordIndex] = useState(0);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (shouldReduceMotion) return;
    const desktop = window.matchMedia("(min-width: 901px)");
    let interval: ReturnType<typeof setInterval> | undefined;
    const sync = () => {
      clearInterval(interval);
      if (desktop.matches)
        interval = setInterval(() => {
          setHeadlineWordIndex((prev) => (prev + 1) % ROTATING_WORDS.length);
        }, 2800);
    };
    sync();
    desktop.addEventListener("change", sync);
    return () => {
      clearInterval(interval);
      desktop.removeEventListener("change", sync);
    };
  }, [shouldReduceMotion]);

  return (
    <section className={styles.hero}>
      <div className={styles.heroLeft}>
        <div className={styles.creativityBadge}>
          <span>✦ WHERE IDEAS MEET ENGINEERING</span> <ChevronRight size={10} />
        </div>

        <h1 className={styles.heroHeading}>
          <span className={styles.mobileHeading}>
            Forging
            <br />
            <span>digital</span>
            <br />
            blueprints<span className={styles.mobileHeadingStar}>✦</span>
          </span>
          <span className={`${styles.heroLine} ${styles.desktopHeading}`}>
            Forging
          </span>
          <span
            className={`${styles.heroLine} ${styles.purpleText} ${styles.desktopHeading}`}
          >
            Digital
          </span>
          <span
            className={`${styles.heroLine} ${styles.heroLineFlex} ${styles.desktopHeading}`}
          >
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
          Forgerix (PromptForge) is an AI project planner that turns your idea into
          PRDs, architecture, database schemas, API specs, and cursor-ready
          prompts, with progress you can follow.
        </p>

        <div className={styles.ctaGroup}>
          <Link href="/register" className={styles.btnHeroPrimary}>
            <div className={styles.btnHeroPrimaryContent}>
              <span className={styles.btnHeroPrimaryTitle}>✦ Start Free</span>
              <span className={styles.btnHeroPrimarySub}>
                No credit card required
              </span>
            </div>
          </Link>
          <Link href="/login" className={styles.btnHeroSecondary}>
            Sign In <span className={styles.btnSecondaryArrow}>↗</span>
          </Link>
        </div>

        <div className={styles.mobileHeroVisual}>
          <span className={styles.mobileVisualLabel}>
            YOUR IDEA. ENGINEERED.
          </span>
          <a
            href="#agents"
            className={styles.mobileBlueprintCard}
            aria-label="Explore the blueprint generation preview"
          >
            <span className={styles.mobileCardHeader}>
              <span>NEW BLUEPRINT</span>
              <ChevronRight size={15} />
            </span>
            <strong>
              From a spark
              <br />
              to a system.
            </strong>
            <span className={styles.mobileCardRow}>
              <span className={styles.mobileReadyDot} />
              Project analysis <span>Ready</span>
            </span>
            <span className={styles.mobileCardRow}>
              <span className={styles.mobileProgressDot} />
              Architecture <span>Next</span>
            </span>
            <span className={styles.mobileCardHint}>Explore the example ↗</span>
          </a>
          <span className={styles.mobileVisualCaption}>
            IDEA → AGENTS → BLUEPRINT
          </span>
        </div>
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
            <a
              key={card.title}
              href={card.href}
              className={styles.refGlassCard}
              data-cursor-hover
            >
              <div className={styles.refGlassIconBox}>
                <Icon size={16} />
              </div>
              <div className={styles.refGlassTextWrap}>
                <div className={styles.refGlassTitle}>{card.title}</div>
                <div className={styles.refGlassDesc}>{card.desc}</div>
              </div>
              <ChevronRight size={14} className={styles.refGlassArrow} />
            </a>
          );
        })}
      </div>
    </section>
  );
}
