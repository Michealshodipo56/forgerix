import Link from "next/link";

import styles from "./landing.module.css";

export function LandingFooter() {
  return (
    <footer className={styles.landingFooter}>
      <div className={styles.footerInner}>
        <div className={styles.footerBrand}>
          <span className={styles.footerLogo}>
            PROMPTFORGE<span className={styles.logoMark}>®</span>
          </span>
          <p className={styles.footerTagline}>
            AI-powered project blueprints for developers, founders, and teams.
          </p>
        </div>

        <div className={styles.footerLinks}>
          <div className={styles.footerCol}>
            <span className={styles.footerColTitle}>PRODUCT</span>
            <a href="#product">Workflow</a>
            <a href="#features">Features</a>
            <a href="#pricing">Pricing</a>
          </div>
          <div className={styles.footerCol}>
            <span className={styles.footerColTitle}>RESOURCES</span>
            <a href="#docs">Documentation</a>
            <Link href="/register">Get Started</Link>
            <Link href="/login">Sign In</Link>
          </div>
        </div>
      </div>

      <div className={styles.footerBottom}>
        <span className={styles.footerCopy}>
          © {new Date().getFullYear()} PROMPTFORGE. ALL RIGHTS RESERVED.
        </span>
      </div>
    </footer>
  );
}
