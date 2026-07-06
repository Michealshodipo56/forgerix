import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { LogoIcon } from "./icons";
import styles from "./landing.module.css";

const navItems = ["Product", "Features", "Pricing", "Solutions", "Docs", "Company"];

export function LandingNavbar() {
  return (
    <nav className={styles.nav}>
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
              className={styles.navLink}
            >
              {item}
            </Link>
          ))}
        </div>

        <div className={styles.navActions}>
          <Link href="/login" className={styles.signInBtn}>
            Sign In
          </Link>
          <Link href="/dashboard" className={styles.gradientBtn}>
            Start Free <ArrowRight size={16} />
          </Link>
        </div>
      </div>
    </nav>
  );
}
