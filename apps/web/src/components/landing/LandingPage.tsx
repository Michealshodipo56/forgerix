"use client";

import { LazyMotion, domAnimation } from "framer-motion";

import { CustomCursor } from "./CustomCursor";
import { GlassRail } from "./GlassRail";
import styles from "./landing.module.css";
import { LandingDashboard } from "./LandingDashboard";
import { LandingDocs } from "./LandingDocs";
import { LandingFAQ } from "./LandingFAQ";
import { LandingFeatures } from "./LandingFeatures";
import { LandingFooter } from "./LandingFooter";
import { LandingHero } from "./LandingHero";
import { LandingLoader } from "./LandingLoader";
import { LandingMarquee } from "./LandingMarquee";
import { LandingNavbar } from "./LandingNavbar";
import { LandingOutputs } from "./LandingOutputs";
import { LandingPricing } from "./LandingPricing";
import { LandingProduct } from "./LandingProduct";
import { LandingStats } from "./LandingStats";
import { LandingWordmark } from "./LandingWordmark";
import { ScrollProgress } from "./ScrollProgress";
import { SectionBackground } from "./SectionBackground";
import sectionStyles from "./sections.module.css";

export function LandingPage() {
  return (
    <LazyMotion features={domAnimation} strict>
      <div data-landing className={styles.page}>
        <CustomCursor />
        <GlassRail />
        <LandingLoader />
        <ScrollProgress />

        <div className={styles.frame}>
          <LandingNavbar />

          <main id="main-content">
            <LandingHero />
          </main>

          <LandingStats />
        </div>

        <div className={sectionStyles.shell}>
          <SectionBackground />
          <div className={sectionStyles.inner}>
            <LandingMarquee />
            <LandingDashboard />
            <LandingProduct />
            <LandingOutputs />
            <LandingFeatures />
            <LandingPricing />
            <LandingFAQ />
            <LandingDocs />
            <LandingFooter />
            <LandingWordmark />
          </div>
        </div>
      </div>
    </LazyMotion>
  );
}
