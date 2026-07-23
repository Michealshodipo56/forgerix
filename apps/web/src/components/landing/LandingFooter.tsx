"use client";

import {
  Github,
  Instagram,
  Linkedin,
  Twitter,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";

import styles from "./sections.module.css";

function scrollTo(e: React.MouseEvent<HTMLAnchorElement>, id: string) {
  e.preventDefault();
  document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
}

const socials = [
  { label: "X", href: "https://x.com", Icon: Twitter },
  { label: "Instagram", href: "https://instagram.com", Icon: Instagram },
  { label: "LinkedIn", href: "https://linkedin.com", Icon: Linkedin },
  { label: "GitHub", href: "https://github.com", Icon: Github },
] as const;

export function LandingFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.footerInner}>
        <div className={styles.footerGrid}>
          <div className={styles.footerBrandBlock}>
            <Link href="/" className={styles.footerBrand}>
              <Image
                src="/landing/logo.png"
                alt=""
                width={28}
                height={28}
                className={styles.footerLogo}
              />
              <span>PromptForge</span>
            </Link>
            <p className={styles.footerTag}>
              PromptForge helps developers plan before they build — describe
              your idea and get the documents your project needs.
            </p>
            <div className={styles.footerSocials}>
              {socials.map(({ label, href, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className={styles.footerSocial}
                >
                  <Icon size={18} strokeWidth={1.75} />
                </a>
              ))}
            </div>
          </div>

          <div className={styles.footerCols}>
            <div className={styles.footerCol}>
              <h4>Product</h4>
              <a href="#features" onClick={(e) => scrollTo(e, "features")}>
                Features
              </a>
              <a href="#pricing" onClick={(e) => scrollTo(e, "pricing")}>
                Pricing
              </a>
              <a href="#platform" onClick={(e) => scrollTo(e, "platform")}>
                Platform
              </a>
              <a href="#product" onClick={(e) => scrollTo(e, "product")}>
                How it works
              </a>
            </div>

            <div className={styles.footerCol}>
              <h4>Resources</h4>
              <a href="#docs" onClick={(e) => scrollTo(e, "docs")}>
                Documentation
              </a>
              <a href="#faq" onClick={(e) => scrollTo(e, "faq")}>
                FAQ
              </a>
              <Link href="/register">Get started</Link>
              <Link href="/login">Sign in</Link>
            </div>

            <div className={styles.footerCol}>
              <h4>Company</h4>
              <a href="#platform" onClick={(e) => scrollTo(e, "platform")}>
                About
              </a>
              <a href="mailto:hello@promptforge.app">Contact</a>
              <Link href="/register">Start free</Link>
              <a href="#pricing" onClick={(e) => scrollTo(e, "pricing")}>
                Plans
              </a>
            </div>
          </div>
        </div>

        <div className={styles.footerBar}>
          <span>
            © {new Date().getFullYear()} PromptForge. All rights reserved.
          </span>
          <div className={styles.footerLegal}>
            <a href="#privacy">Privacy Policy</a>
            <a href="#terms">Terms of Service</a>
            <a href="#cookies">Cookies Settings</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
