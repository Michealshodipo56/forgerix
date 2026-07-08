"use client";

import { LandingNavbar } from "./LandingNavbar";
import { LandingHero } from "./LandingHero";
import { TrustedBy } from "./TrustedBy";
import { FeaturesGrid } from "./FeaturesGrid";
import { DashboardPreview } from "./DashboardPreview";
import { HowItWorks } from "./HowItWorks";
import { FinalCTA } from "./FinalCTA";
import { LandingFooter } from "./LandingFooter";
import { MotionProvider } from "./motion";
import styles from "./landing.module.css";

export function LandingPage() {
  return (
    <MotionProvider className={styles.page}>
      <LandingNavbar />
      <main id="main-content">
      <LandingHero />
      <TrustedBy />
      <FeaturesGrid />
      <DashboardPreview />
      <HowItWorks />
      <FinalCTA />
      </main>
      <LandingFooter />
    </MotionProvider>
  );
}
