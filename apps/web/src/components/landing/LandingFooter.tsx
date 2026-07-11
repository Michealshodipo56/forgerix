"use client";

import Link from "next/link";

import styles from "./sections.module.css";

function scrollTo(e: React.MouseEvent<HTMLAnchorElement>, id: string) {
  e.preventDefault();
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
}

export function LandingFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerGrid}>
        <div>
          <div className={styles.footerBrand}>PROMPTFORGE®</div>
          <p className={styles.footerTag}>
            AI-powered project blueprints for developers, founders, and teams.
          </p>
        </div>

        <div className={styles.footerCol}>
          <h4>Product</h4>
          <a href="#faq" onClick={(e) => scrollTo(e, "faq")}>
            FAQ
          </a>
          <a href="#platform" onClick={(e) => scrollTo(e, "platform")}>
            Platform
          </a>
          <a href="#features" onClick={(e) => scrollTo(e, "features")}>
            Features
          </a>
          <a href="#pricing" onClick={(e) => scrollTo(e, "pricing")}>
            Pricing
          </a>
        </div>

        <div className={styles.footerCol}>
          <h4>Resources</h4>
          <a href="#docs" onClick={(e) => scrollTo(e, "docs")}>
            Documentation
          </a>
          <Link href="/register">Get started</Link>
          <Link href="/login">Sign in</Link>
        </div>
      </div>

      <div className={styles.footerBar}>
        © {new Date().getFullYear()} PromptForge. All rights reserved.
      </div>
    </footer>
  );
}
