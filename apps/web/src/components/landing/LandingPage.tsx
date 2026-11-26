"use client";

import { LazyMotion, domAnimation } from "framer-motion";

import { GlassRail } from "./GlassRail";
import styles from "./landing.module.css";
import { LandingHero } from "./LandingHero";
import { LandingNarrative } from "./LandingNarrative";
import { LandingNavbar } from "./LandingNavbar";
import { LandingStats } from "./LandingStats";
import { ScrollProgress } from "./ScrollProgress";

export function LandingPage() {
  return (
    <LazyMotion features={domAnimation} strict>
      <div data-landing className={styles.page}>
        <ScrollProgress />

        <div className={styles.frame}>
          <GlassRail />
          <LandingNavbar />

          <div>
            <LandingHero />
          </div>

          <LandingStats />
        </div>

        <main id="main-content">
          <LandingNarrative />
        </main>
      </div>
    </LazyMotion>
  );
}
