"use client";

import { useEffect, useState } from "react";

import { AppEntryLink as Link } from "./AppEntryLink";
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
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [menuOpen]);

  function handleNavClick(e: React.MouseEvent<HTMLAnchorElement>, href: string) {
    scrollToSection(e, href);
    setMenuOpen(false);
  }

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
        <button
          className={`${styles.hamburgerCircle} ${menuOpen ? styles.hamburgerActive : ""}`}
          type="button"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          aria-expanded={menuOpen}
          aria-controls="landing-mobile-menu"
          onClick={() => setMenuOpen((v) => !v)}
        >
          <span />
          <span />
          <span />
        </button>
      </div>

      <div
        id="landing-mobile-menu"
        className={`${styles.mobileMenu} ${menuOpen ? styles.mobileMenuOpen : ""}`}
        aria-hidden={!menuOpen}
      >
        <ul className={styles.mobileMenuLinks}>
          {navItems.map((item) => (
            <li key={item.label}>
              <a href={item.href} onClick={(e) => handleNavClick(e, item.href)}>
                {item.label}
              </a>
            </li>
          ))}
        </ul>
        <div className={styles.mobileMenuActions}>
          <Link
            href="/login"
            className={styles.mobileMenuSignIn}
            onClick={() => setMenuOpen(false)}
          >
            SIGN IN <span className={styles.arrowSymbol}>↗</span>
          </Link>
          <Link
            href="/register"
            className={styles.btnPill}
            onClick={() => setMenuOpen(false)}
          >
            GET STARTED <span className={styles.arrowSymbol}>↗</span>
          </Link>
        </div>
      </div>
    </nav>
  );
}
