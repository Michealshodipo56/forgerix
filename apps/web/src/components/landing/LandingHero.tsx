"use client";

import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ArrowRight,
  Play,
  Check,
  Brain,
  Network,
  Terminal,
  FileCheck,
} from "lucide-react";
import { Magnetic, motionStyles } from "./motion";
import styles from "./landing.module.css";

const AnvilScene = dynamic(() => import("@/components/anvil/AnvilScene"), {
  ssr: false,
  loading: () => (
    <div className={styles.anvilLoading}>
      <div className={styles.anvilGlow} />
      <span>Loading 3D Experience...</span>
    </div>
  ),
});

const floatingCards = [
  {
    icon: Brain,
    label: "Multi-Agent Pipeline",
    position: styles.floatingCardTopLeft,
  },
  {
    icon: Network,
    label: "Architecture Blueprints",
    position: styles.floatingCardTopRight,
  },
  {
    icon: Terminal,
    label: "AI-Ready Prompts",
    position: styles.floatingCardBottomLeft,
  },
  {
    icon: FileCheck,
    label: "Validated Specs",
    position: styles.floatingCardBottomRight,
  },
];

export function LandingHero() {
  return (
    <section className={styles.hero}>
      <div className={styles.container}>
        <div className={styles.heroGrid}>
          <div
            className={`${styles.heroContent} ${motionStyles.heroParallaxContent}`}
          >
            <div
              className={`${styles.badge} ${motionStyles.badgeShimmer} ${motionStyles.heroEntrance}`}
            >
              ✦ AI-POWERED • ENGINEERING BLUEPRINTS
            </div>

            <h1 className={styles.heroTitle}>
              <span
                className={`${styles.heroTitleWhite} ${motionStyles.heroEntrance} ${motionStyles.heroEntranceDelay1}`}
              >
                Plan.
              </span>
              <span
                className={`${styles.heroTitleGradient} ${motionStyles.gradientTextAnim} ${motionStyles.heroEntrance} ${motionStyles.heroEntranceDelay2}`}
              >
                Architect.
              </span>
              <span
                className={`${styles.heroTitleGradientBuild} ${motionStyles.gradientTextAnimBuild} ${motionStyles.heroEntrance} ${motionStyles.heroEntranceDelay3}`}
              >
                Build.
              </span>
            </h1>

            <p
              className={`${styles.heroSubtitle} ${motionStyles.heroEntrance} ${motionStyles.heroEntranceDelay3}`}
            >
              PromptForge transforms raw ideas into complete engineering
              blueprints, with automated PRDs, system architecture, and
              AI-ready prompts, in minutes.
            </p>

            <div
              className={`${styles.heroCtas} ${motionStyles.heroEntrance} ${motionStyles.heroEntranceDelay4}`}
            >
              <Magnetic strength={0.22}>
                <Link
                  href="/dashboard"
                  className={`${styles.gradientBtn} ${styles.gradientBtnLg} ${motionStyles.motionBtn} ${motionStyles.motionBtnGlow}`}
                >
                  Start Free Planning <ArrowRight size={18} />
                </Link>
              </Magnetic>
              <Magnetic strength={0.18}>
                <button
                  type="button"
                  className={`${styles.demoBtn} ${motionStyles.motionBtn}`}
                >
                  <span className={styles.playIcon}>
                    <Play size={14} fill="#00D2FF" color="#00D2FF" />
                  </span>
                  Watch Demo
                </button>
              </Magnetic>
            </div>

            <div
              className={`${styles.trustItems} ${motionStyles.heroEntrance} ${motionStyles.heroEntranceDelay5}`}
            >
              {["No Credit Card", "Setup in Minutes", "Free for Personal Use"].map(
                (item) => (
                  <div key={item} className={styles.trustItem}>
                    <Check size={15} className={styles.trustCheck} />
                    {item}
                  </div>
                ),
              )}
            </div>
          </div>

          <div
            className={`${styles.heroVisual} ${motionStyles.heroParallaxVisual}`}
          >
            <div className={styles.anvilContainer}>
              <div className={styles.anvilScene}>
                <AnvilScene />
              </div>

              <svg
                className={`${styles.connectorLines} ${motionStyles.connectorAnim}`}
                viewBox="0 0 500 560"
              >
                <line
                  x1="80"
                  y1="100"
                  x2="220"
                  y2="220"
                  stroke="rgba(0,210,255,0.25)"
                  strokeWidth="1"
                />
                <line
                  x1="420"
                  y1="120"
                  x2="280"
                  y2="230"
                  stroke="rgba(0,210,255,0.25)"
                  strokeWidth="1"
                />
                <line
                  x1="60"
                  y1="400"
                  x2="210"
                  y2="310"
                  stroke="rgba(138,43,226,0.25)"
                  strokeWidth="1"
                />
                <line
                  x1="440"
                  y1="420"
                  x2="290"
                  y2="320"
                  stroke="rgba(138,43,226,0.25)"
                  strokeWidth="1"
                />
              </svg>

              <div className={styles.floatingCardsLayer}>
                {floatingCards.map((card) => {
                  const Icon = card.icon;
                  return (
                    <div
                      key={card.label}
                      className={`${styles.floatingCard} ${card.position}`}
                    >
                      <div className={styles.floatingCardIcon}>
                        <Icon size={18} />
                      </div>
                      <span className={styles.floatingCardText}>{card.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
