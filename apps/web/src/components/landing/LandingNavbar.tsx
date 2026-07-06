"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LogoIcon } from "./icons";
import { Magnetic, motionStyles } from "./motion";
import styles from "./landing.module.css";

const navItems = ["Product", "Features", "Pricing", "Solutions", "Docs", "Company"];

export function LandingNavbar() {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <nav className={`${styles.nav} ${scrolled ? motionStyles.navScrolled : ""}`}>
      <div className={styles.navInner}>
        <Link href="/" className={styles.logo}>
          <LogoIcon size={30} />
          <span className={styles.logoText}>PromptForge</span>
        </Link>

        <div className={styles.navLinks}>
          {navItems.map((item) => (
            <Link
              key={item}
              href={`/${item.toLowerCase()}`}
              className={`${styles.navLink} ${motionStyles.navLinkMotion}`}
            >
              {item}
            </Link>
          ))}
        </div>

        <div className={styles.navActions}>
          <Magnetic strength={0.2}>
            <Link href="/login" className={styles.signInBtn}>
              Sign In
            </Link>
          </Magnetic>
          <Magnetic strength={0.25}>
            <Link
              href="/dashboard"
              className={`${styles.gradientBtn} ${motionStyles.motionBtn} ${motionStyles.motionBtnGlow}`}
            >
              Start Free <ArrowRight size={16} />
            </Link>
          </Magnetic>
        </div>
      </div>
    </nav>
  );
}
