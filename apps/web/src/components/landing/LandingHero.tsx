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
import styles from "./landing.module.css";

// Dynamically import WebGL component to avoid SSR issues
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
          <div className={styles.heroContent}>
            <div className={styles.badge}>
              ✦ AI-POWERED • ENGINEERING BLUEPRINTS
            </div>

            <h1 className={styles.heroTitle}>
              <span className={styles.heroTitleWhite}>Plan.</span>
              <span className={styles.heroTitleGradient}>Architect.</span>
              <span className={styles.heroTitleGradientBuild}>Build.</span>
            </h1>

            <p className={styles.heroSubtitle}>
              PromptForge transforms raw ideas into complete engineering
              blueprints, with automated PRDs, system architecture, and
              AI-ready prompts, in minutes.
            </p>

            <div className={styles.heroCtas}>
              <Link
                href="/dashboard"
                className={`${styles.gradientBtn} ${styles.gradientBtnLg}`}
              >
                Start Free Planning <ArrowRight size={18} />
              </Link>
              <button type="button" className={styles.demoBtn}>
                <span className={styles.playIcon}>
                  <Play size={14} fill="#00D2FF" color="#00D2FF" />
                </span>
                Watch Demo
              </button>
            </div>

            <div className={styles.trustItems}>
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

          <div className={styles.heroVisual}>
            <div className={styles.anvilContainer}>
              {/* WebGL Anvil Scene */}
              <div className={styles.anvilScene}>
                <AnvilScene />
              </div>

              {/* Connector lines to floating cards */}
              <svg className={styles.connectorLines} viewBox="0 0 500 560">
                <line
                  x1="80"
                  y1="100"
                  x2="220"
                  y2="220"
                  stroke="rgba(99,102,241,0.3)"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                <line
                  x1="420"
                  y1="120"
                  x2="280"
                  y2="230"
                  stroke="rgba(139,92,246,0.3)"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                <line
                  x1="60"
                  y1="400"
                  x2="210"
                  y2="310"
                  stroke="rgba(236,72,153,0.3)"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
                <line
                  x1="440"
                  y1="420"
                  x2="290"
                  y2="320"
                  stroke="rgba(16,185,129,0.3)"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
              </svg>

              {/* Floating info cards */}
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
