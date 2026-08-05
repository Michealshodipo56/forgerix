"use client";

import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";

import { HeroSpotlight } from "./HeroSpotlight";
import styles from "./landing.module.css";

const ROTATING_WORDS = [
  "BLUEPRINTS",
  "ARCHITECTURE",
  "PIPELINES",
  "WORKFLOWS",
  "SYSTEMS",
];

const floatingCards = [
  {
    id: "card-1",
    className: styles.card1,
    startIndex: 0,
  },
  {
    id: "card-2",
    className: styles.card2,
    startIndex: 5,
  },
  {
    id: "card-3",
    className: styles.card3,
    startIndex: 10,
  },
];

const capabilityCards = [
  { title: "BUSINESS ANALYSIS", lines: ["MARKET INSIGHTS,", "GOALS, RISKS"] },
  { title: "PRD", lines: ["FEATURE SCOPE,", "SUCCESS METRICS"] },
  { title: "SYSTEM ARCHITECTURE", lines: ["SERVICES, FLOWS,", "TRADEOFFS"] },
  { title: "DATABASE DESIGN", lines: ["SCHEMA MODELS,", "INDEX STRATEGY"] },
  { title: "FRONTEND BLUEPRINT", lines: ["UI STRUCTURE,", "COMPONENT MAP"] },
  { title: "BACKEND BLUEPRINT", lines: ["API LAYERS,", "SERVICE CONTRACTS"] },
  { title: "API SPECIFICATION", lines: ["ENDPOINTS,", "REQUEST/RESPONSE"] },
  { title: "SECURITY REVIEW", lines: ["THREATS, CONTROLS,", "HARDENING"] },
  { title: "SCALABILITY ANALYSIS", lines: ["BOTTLENECKS,", "GROWTH PLAN"] },
  { title: "TESTING STRATEGY", lines: ["UNIT, INTEGRATION,", "E2E COVERAGE"] },
  { title: "DEPLOYMENT PLAN", lines: ["RELEASE STEPS,", "ROLLBACK SAFETY"] },
  { title: "DEVOPS PIPELINE", lines: ["CI/CD WORKFLOWS,", "QUALITY GATES"] },
  { title: "CURSOR PROMPTS", lines: ["TASK-SPECIFIC,", "CODE-AWARE FLOWS"] },
  { title: "AI AGENT PIPELINE", lines: ["ORCHESTRATION,", "HANDOFF LOGIC"] },
  { title: "TECH DOCS", lines: ["ENGINEERING NOTES,", "HANDOVER READY"] },
];

export function LandingHero() {
  const rightRef = useRef<HTMLDivElement>(null);
  const [rotationStep, setRotationStep] = useState(0);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const [headlineWordIndex, setHeadlineWordIndex] = useState(0);
  const shouldReduceMotion = useReducedMotion();

  useEffect(() => {
    if (shouldReduceMotion) return;

    const interval = setInterval(() => {
      setHeadlineWordIndex((prev) => (prev + 1) % ROTATING_WORDS.length);
    }, 2800);

    return () => clearInterval(interval);
  }, [shouldReduceMotion]);

  useEffect(() => {
    let rotationTimeout: ReturnType<typeof setTimeout> | null = null;
    let fadeTimeout: ReturnType<typeof setTimeout> | null = null;

    const scheduleRotation = () => {
      const delayMs = 6000 + Math.random() * 2000;
      rotationTimeout = setTimeout(() => {
        setIsTransitioning(true);

        fadeTimeout = setTimeout(() => {
          setRotationStep((prev) => (prev + 1) % capabilityCards.length);
          setIsTransitioning(false);
          scheduleRotation();
        }, 280);
      }, delayMs);
    };

    scheduleRotation();

    return () => {
      if (rotationTimeout) clearTimeout(rotationTimeout);
      if (fadeTimeout) clearTimeout(fadeTimeout);
    };
  }, []);

  useEffect(() => {
    const container = rightRef.current;
    if (!container) return;

    const cards = container.querySelectorAll<HTMLElement>("[data-glass-card]");
    const rafByCard = new WeakMap<HTMLElement, number>();

    const handlers = Array.from(cards).map((card) => {
      const onMove = (e: MouseEvent) => {
        const clientX = e.clientX;
        const clientY = e.clientY;
        const prev = rafByCard.get(card);
        if (prev) cancelAnimationFrame(prev);
        rafByCard.set(
          card,
          requestAnimationFrame(() => {
            const rect = card.getBoundingClientRect();
            const x = clientX - rect.left;
            const y = clientY - rect.top;
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            const rotateX = ((y - centerY) / centerY) * -6;
            const rotateY = ((x - centerX) / centerX) * 6;
            card.style.transform = `perspective(600px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;
          }),
        );
      };

      const onLeave = () => {
        const prev = rafByCard.get(card);
        if (prev) cancelAnimationFrame(prev);
        card.style.transform = "";
      };

      card.addEventListener("mousemove", onMove, { passive: true });
      card.addEventListener("mouseleave", onLeave);

      return { card, onMove, onLeave };
    });

    return () => {
      handlers.forEach(({ card, onMove, onLeave }) => {
        card.removeEventListener("mousemove", onMove);
        card.removeEventListener("mouseleave", onLeave);
      });
    };
  }, []);

  const activeCards = useMemo(
    () =>
      floatingCards.map((card) => {
        const contentIndex =
          (card.startIndex + rotationStep) % capabilityCards.length;
        return {
          ...card,
          content: capabilityCards[contentIndex],
        };
      }),
    [rotationStep],
  );

  return (
    <section className={styles.hero}>
      <div className={styles.heroLeft}>
        <div className={styles.creativityBadge}>
          <span>WHERE IDEAS MEET ENGINEERING</span> ↘
        </div>

        <h1 className={styles.heroHeading}>
          <span className={styles.heroLine}>FORGING</span>
          <span className={`${styles.heroLine} ${styles.purpleText}`}>DIGITAL</span>
          <span className={`${styles.heroLine} ${styles.heroLineFlex}`}>
            <span className={styles.titleStar}>✦</span>
            <span className={styles.wordRotateContainer}>
              <span className={styles.wordRotateSizer} aria-hidden="true">
                ARCHITECTURE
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

        <p className={styles.heroSub}>
          PROMPTFORGE IS AN AI-POWERED PROJECT PLANNER THAT TURNS YOUR IDEA INTO
          PRDS, ARCHITECTURE, DATABASE SCHEMAS, API SPECS, AND CURSOR-READY
          PROMPTS — IN MINUTES.
        </p>

        <div className={styles.ctaGroup}>
          <Link href="/register" className={styles.btnHero}>
            <span className={styles.btnStar}>✦</span> START FREE
          </Link>
          <Link href="/login" className={styles.btnSecondary}>
            SIGN IN <span className={styles.btnSecondaryArrow}>↗</span>
          </Link>
        </div>
      </div>

      <div className={styles.heroRight} ref={rightRef}>
        <HeroSpotlight />
        <div className={styles.techCoords}>
          <div>✦ 11 AGENTS</div>
          <div>✦ 10+ DOCS</div>
          <div>✦ 5 MIN</div>
        </div>

        {activeCards.map((card) => (
          <div
            key={card.id}
            data-glass-card
            data-cursor-hover
            className={`${styles.glassCard} ${card.className}`}
          >
            <div
              className={`${styles.cardTitleWrap} ${
                isTransitioning ? styles.cardTitleWrapHidden : ""
              }`}
            >
              <span className={styles.cardMainTitle}>{card.content.title}</span>
              {card.content.lines.map((line) => (
                <span key={line} className={styles.cardLine}>
                  {line}
                </span>
              ))}
            </div>
            <Link href="/register" className={styles.arrowLink}>
              ↗
            </Link>
          </div>
        ))}

        <div className={styles.indicatorNode} data-cursor-hover />

        <span className={`${styles.sparkle} ${styles.sparkle1}`}>✦</span>
        <span className={`${styles.sparkle} ${styles.sparkle2}`}>✦</span>
        <span className={`${styles.sparkle} ${styles.sparkle3}`}>✦</span>
        <span className={`${styles.sparkle} ${styles.sparkle4}`}>✦</span>
      </div>
    </section>
  );
}
