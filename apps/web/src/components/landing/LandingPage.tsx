import { LandingNavbar } from "./LandingNavbar";
import { LandingHero } from "./LandingHero";
import { TrustedBy } from "./TrustedBy";
import { FeaturesGrid } from "./FeaturesGrid";
import { DashboardPreview } from "./DashboardPreview";
import { HowItWorks } from "./HowItWorks";
import { FinalCTA } from "./FinalCTA";
import { LandingFooter } from "./LandingFooter";
import styles from "./landing.module.css";

export function LandingPage() {
  return (
    <div className={styles.page}>
      <LandingNavbar />
      <LandingHero />
      <TrustedBy />
      <FeaturesGrid />
      <DashboardPreview />
      <HowItWorks />
      <FinalCTA />
      <LandingFooter />
    </div>
  );
}
