"use client";

import Link from "next/link";

import styles from "./landing.module.css";

const navItems = [
  { label: "Platform", href: "#platform" },
  { label: "Product", href: "#product" },
  { label: "Features", href: "#features" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
];

function scrollToSection(e: React.MouseEvent<HTMLAnchorElement>, href: string) {
  e.preventDefault();
  const id = href.replace("#", "");
  const target = document.getElementById(id);
  if (target) {
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

export function LandingNavbar() {
  return (
    <nav className={styles.navbar}>
      <Link href="/" className={styles.logo}>
        PROMPTFORGE<span className={styles.logoMark}>®</span>
      </Link>

      <ul className={styles.navLinks}>
        {navItems.map((item) => (
          <li key={item.label}>
            <a
              href={item.href}
              onClick={(e) => scrollToSection(e, item.href)}
            >
              {item.label}
            </a>
          </li>
        ))}
      </ul>

      <div className={styles.navRight}>
        <Link href="/register" className={styles.btnPill}>
          GET STARTED <span className={styles.arrowSymbol}>↗</span>
        </Link>
        <button className={styles.hamburgerCircle} type="button" aria-label="Menu">
          <span />
          <span />
          <span />
        </button>
      </div>
    </nav>
  );
}
