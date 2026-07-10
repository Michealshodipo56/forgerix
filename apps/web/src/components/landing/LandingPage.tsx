"use client";

import { Inter, Space_Mono, Unbounded } from "next/font/google";

import { CustomCursor } from "./CustomCursor";
import { GlassRail } from "./GlassRail";
import { LandingCTA } from "./LandingCTA";
import { LandingDocs } from "./LandingDocs";
import { LandingFeatures } from "./LandingFeatures";
import { LandingFooter } from "./LandingFooter";
import { LandingHero } from "./LandingHero";
import { LandingLoader } from "./LandingLoader";
import { LandingMarquee } from "./LandingMarquee";
import { LandingNavbar } from "./LandingNavbar";
import { LandingPricing } from "./LandingPricing";
import { LandingProduct } from "./LandingProduct";
import { LandingStats } from "./LandingStats";
import { ScrollProgress } from "./ScrollProgress";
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

const particles = [
  { id: 1, className: "particleSm", style: { top: "6%", left: "6%" } },
  { id: 2, className: "particleMd", style: { top: "10%", left: "34%" } },
  { id: 3, className: "particleXs", style: { top: "8%", left: "58%" } },
  { id: 4, className: "particleLg", style: { top: "12%", left: "86%" } },
  { id: 5, className: "particleSm", style: { top: "28%", left: "12%" } },
  { id: 6, className: "particleMd", style: { top: "32%", left: "42%" } },
  { id: 7, className: "particleXs", style: { top: "26%", left: "70%" } },
  { id: 8, className: "particleLg", style: { top: "38%", left: "92%" } },
  { id: 9, className: "particleSm", style: { top: "52%", left: "4%" } },
  { id: 10, className: "particleXs", style: { top: "56%", left: "30%" } },
  { id: 11, className: "particleSm", style: { top: "50%", left: "56%" } },
  { id: 12, className: "particleMd", style: { top: "58%", left: "82%" } },
  { id: 13, className: "particleXs", style: { top: "74%", left: "10%" } },
  { id: 14, className: "particleSm", style: { top: "78%", left: "38%" } },
  { id: 15, className: "particleXs", style: { top: "84%", left: "66%" } },
  { id: 16, className: "particleMd", style: { top: "90%", left: "90%" } },
] as const;

export function LandingPage() {
  return (
    <div
      className={`${styles.page} ${inter.variable} ${spaceMono.variable} ${unbounded.variable}`}
    >
      <div className={styles.particleLayer} aria-hidden>
        {particles.map((particle) => (
          <span
            key={particle.id}
            className={`${styles.particle} ${styles[particle.className]}`}
            style={particle.style}
          />
        ))}
      </div>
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
        <div className={sectionStyles.inner}>
          <LandingMarquee />
          <LandingProduct />
          <LandingFeatures />
          <LandingPricing />
          <LandingDocs />
          <LandingCTA />
          <LandingFooter />
        </div>
      </div>
    </div>
  );
}
