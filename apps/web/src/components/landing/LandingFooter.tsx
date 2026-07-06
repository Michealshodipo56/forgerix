"use client";

import { useState } from "react";
import Link from "next/link";
import { Github, Twitter, Linkedin } from "lucide-react";
import { LogoIcon } from "./icons";
import styles from "./landing.module.css";

const productLinks = ["Features", "Pricing", "Templates", "Integrations"];
const resourceLinks = ["Documentation", "Blog", "Community", "Support"];
const companyLinks = ["About", "Careers", "Contact", "Partners"];

export function LandingFooter() {
  const [email, setEmail] = useState("");

  return (
    <footer className={styles.footer}>
      <div className={styles.container}>
        <div className={styles.footerGrid}>
          <div className={styles.footerBrand}>
            <Link href="/" className={styles.logo}>
              <LogoIcon size={30} />
              <span className={styles.logoText}>PromptForge</span>
            </Link>
            <p>
              Transform ideas into production-ready blueprints with AI-powered
              planning and architecture.
            </p>
            <div className={styles.socialLinks}>
              <a href="#" className={styles.socialLink} aria-label="GitHub">
                <Github size={16} />
              </a>
              <a href="#" className={styles.socialLink} aria-label="Twitter">
                <Twitter size={16} />
              </a>
              <a href="#" className={styles.socialLink} aria-label="LinkedIn">
                <Linkedin size={16} />
              </a>
            </div>
          </div>

          <div className={styles.footerCol}>
            <h4>Product</h4>
            <div className={styles.footerLinks}>
              {productLinks.map((link) => (
                <Link
                  key={link}
                  href={`/${link.toLowerCase()}`}
                  className={styles.footerLink}
                >
                  {link}
                </Link>
              ))}
            </div>
          </div>

          <div className={styles.footerCol}>
            <h4>Resources</h4>
            <div className={styles.footerLinks}>
              {resourceLinks.map((link) => (
                <Link
                  key={link}
                  href={`/${link.toLowerCase()}`}
                  className={styles.footerLink}
                >
                  {link}
                </Link>
              ))}
            </div>
          </div>

          <div className={styles.footerCol}>
            <h4>Company</h4>
            <div className={styles.footerLinks}>
              {companyLinks.map((link) => (
                <Link
                  key={link}
                  href={`/${link.toLowerCase()}`}
                  className={styles.footerLink}
                >
                  {link}
                </Link>
              ))}
            </div>
          </div>

          <div className={styles.footerCol}>
            <h4>Stay Updated</h4>
            <p className={styles.newsletterDesc}>
              Get the latest updates and product news.
            </p>
            <form
              className={styles.newsletterForm}
              onSubmit={(e) => e.preventDefault()}
            >
              <input
                type="email"
                placeholder="Enter your email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={styles.newsletterInput}
              />
              <button type="submit" className={styles.subscribeBtn}>
                Subscribe
              </button>
            </form>
          </div>
        </div>

        <div className={styles.footerBottom}>
          <div>© 2024 PromptForge. All rights reserved.</div>
          <div className={styles.footerLegal}>
            <Link href="/privacy">Privacy Policy</Link>
            <Link href="/terms">Terms of Service</Link>
            <Link href="/cookies">Cookie Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
