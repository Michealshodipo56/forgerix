"use client";

import { useEffect, useRef, useState } from "react";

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
    target.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "start",
    });
  }
}

export function LandingNavbar() {
  const [menuOpen, setMenuOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!menuOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMenuOpen(false);
        menuButtonRef.current?.focus();
      }
    };
    const closeOutside = (event: Event) => {
      if (
        event.target instanceof Node &&
        !navRef.current?.contains(event.target)
      ) {
        setMenuOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("focusin", closeOutside);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("focusin", closeOutside);
    };
  }, [menuOpen]);

  function handleNavClick(
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string,
  ) {
    scrollToSection(e, href);
    setMenuOpen(false);
  }

  return (
    <nav ref={navRef} className={styles.navbar} aria-label="Main navigation">
      <Link href="/" className={styles.logo}>
        PROMPTFORGE<span className={styles.logoMark}>®</span>
      </Link>

      <ul className={styles.navLinks}>
        {navItems.map((item) => (
          <li key={item.label}>
            <a href={item.href} onClick={(e) => scrollToSection(e, item.href)}>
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
          ref={menuButtonRef}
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
