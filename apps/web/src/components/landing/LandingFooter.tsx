"use client";

import { Sparkles, Twitter, Github, Linkedin, Disc as Discord, ArrowRight, ArrowUp } from "lucide-react";

import { Reveal } from "./Reveal";
import styles from "./sections.module.css";

const socials = [
  { label: "Twitter", href: "https://x.com", Icon: Twitter },
  { label: "GitHub", href: "https://github.com", Icon: Github },
  { label: "Discord", href: "https://discord.com", Icon: Discord },
  { label: "LinkedIn", href: "https://linkedin.com", Icon: Linkedin },
];

export function LandingFooter() {
  return (
    <footer className={styles.darkFooter}>
      <Reveal className={styles.darkFooterInner}>
        <div className={styles.darkFooterGrid}>
          <div className={styles.darkFooterBrandCol}>
            <div className={styles.darkFooterLogo}>
              <Sparkles size={18} color="#8b5cf6" />
              <span>PROMPTFORGE</span>
            </div>
            <p className={styles.darkFooterTag}>
              An AI project planner built for developers and teams.
            </p>
            <div className={styles.darkFooterSocials}>
              {socials.map(({ label, href, Icon }) => (
                <a
                  key={label}
                  href={href}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={label}
                  className={styles.darkFooterSocial}
                >
                  <Icon size={15} />
                </a>
              ))}
            </div>
          </div>

          <div className={styles.darkFooterLinkCols}>
            <div className={styles.darkFooterCol}>
              <h4>Product</h4>
              <a href="#how-it-works">Features</a>
              <a href="#how-it-works">How it Works</a>
              <a href="#documents">Templates</a>
              <a href="#how-it-works">Changelog</a>
            </div>

            <div className={styles.darkFooterCol}>
              <h4>Company</h4>
              <a href="#workspace">About</a>
              <a href="#workspace">Blog</a>
              <a href="#workspace">Careers</a>
              <a href="mailto:hello@promptforge.app">Contact</a>
            </div>

            <div className={styles.darkFooterCol}>
              <h4>Resources</h4>
              <a href="#documents">Documentation</a>
              <a href="#documents">API Reference</a>
              <a href="#trust">Community</a>
            </div>

            <div className={styles.darkFooterCol}>
              <h4>Legal</h4>
              <a href="#privacy">Privacy Policy</a>
              <a href="#terms">Terms of Service</a>
              <a href="#security">Security</a>
              <a href="#status">Status</a>
            </div>
          </div>

          <div className={styles.darkFooterSubscribeCol}>
            <h4>Stay in the loop</h4>
            <p>Get product updates and AI engineering insights straight to your inbox.</p>
            <form onSubmit={(e) => e.preventDefault()} className={styles.darkFooterForm}>
              <input type="email" placeholder="Enter your email" className={styles.darkFooterInput} />
              <button type="submit" className={styles.darkFooterSubmit} aria-label="Subscribe">
                <ArrowRight size={14} />
              </button>
            </form>
          </div>
        </div>

        <div className={styles.darkFooterBottom}>
          <span>© 2024 PromptForge</span>
          <button
            type="button"
            className={styles.darkFooterBackTop}
            onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
            aria-label="Back to top"
          >
            <ArrowUp size={14} />
          </button>
        </div>
      </Reveal>
    </footer>
  );
}
