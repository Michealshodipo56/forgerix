"use client";

import { Inter, Space_Mono, Unbounded } from "next/font/google";
import { LazyMotion, domAnimation } from "framer-motion";

import { CustomCursor } from "./CustomCursor";
import { GlassRail } from "./GlassRail";
import { LandingDocs } from "./LandingDocs";
import { LandingFAQ } from "./LandingFAQ";
import { LandingFeatures } from "./LandingFeatures";
import { LandingFooter } from "./LandingFooter";
import { LandingMarquee } from "./LandingMarquee";
import { LandingNavbar } from "./LandingNavbar";
import { LandingOutputs } from "./LandingOutputs";
import { LandingPricing } from "./LandingPricing";
import { LandingProduct } from "./LandingProduct";
import { SectionBackground } from "./SectionBackground";
import { ScrollProgress } from "./ScrollProgress";
import { LandingHero } from "./LandingHero";
import { LandingLoader } from "./LandingLoader";
import { LandingStats } from "./LandingStats";
import { LandingWordmark } from "./LandingWordmark";
import { LandingDashboard } from "./LandingDashboard";
import sectionStyles from "./sections.module.css";
import styles from "./landing.module.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "900"],
  display: "swap",
  variable: "--landing-inter",
});

const spaceMono = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  variable: "--landing-space-mono",
});

const unbounded = Unbounded({
  subsets: ["latin"],
  weight: ["400", "700", "800", "900"],
  display: "swap",
  variable: "--landing-unbounded",
});

export function LandingPage() {
  return (
    <LazyMotion features={domAnimation} strict>
      <div
        data-landing
        className={`${styles.page} ${inter.variable} ${spaceMono.variable} ${unbounded.variable}`}
      >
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
