"use client";

import { LazyMotion, domAnimation } from "framer-motion";

import { CustomCursor } from "./CustomCursor";
import { GlassRail } from "./GlassRail";
import styles from "./landing.module.css";
import { LandingDashboard } from "./LandingDashboard";
import { LandingOutputs } from "./LandingOutputs";
import { LandingHowItWorks } from "./LandingHowItWorks";
import { LandingFAQ } from "./LandingFAQ";
import { LandingFeatures } from "./LandingFeatures";
import { LandingComparison } from "./LandingComparison";
import { LandingTrustModels } from "./LandingTrustModels";
import { LandingFooter } from "./LandingFooter";
import { LandingHero } from "./LandingHero";
import { LandingLoader } from "./LandingLoader";
import { LandingNavbar } from "./LandingNavbar";
import { LandingPricing } from "./LandingPricing";
import { LandingStats } from "./LandingStats";
import { ScrollProgress } from "./ScrollProgress";
import sectionStyles from "./sections.module.css";

export function LandingPage() {
  return (
    <LazyMotion features={domAnimation} strict>
      <div data-landing className={styles.page}>
        <CustomCursor />
        <LandingLoader />
        <ScrollProgress />

        <div className={styles.frame}>
          <GlassRail />
          <LandingNavbar />

          <main id="main-content">
            <LandingHero />
          </main>

          <LandingStats />
        </div>

        <div className={sectionStyles.shell}>
          <div className={sectionStyles.inner}>
            <LandingHowItWorks />
            <LandingOutputs />
            <LandingDashboard />
            <LandingFeatures />
            <LandingComparison />
            <LandingTrustModels />
            <div className={sectionStyles.pricingFaqWrapper}>
              <LandingPricing />
              <LandingFAQ />
            </div>
            <LandingFooter />
          </div>
        </div>
      </div>
    </LazyMotion>
  );
}
