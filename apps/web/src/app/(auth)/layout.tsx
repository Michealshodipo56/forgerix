"use client";

import { AnimatePresence, LazyMotion, domAnimation, m } from "framer-motion";
import { Inter, Space_Mono, Unbounded } from "next/font/google";
import { usePathname } from "next/navigation";
import React from "react";

import styles from "./layout.module.css";

// Mirrors the landing page's type system (see LandingPage.tsx) so the auth
// pages share the same design system while it's rolled out page by page.
const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "900"],
  display: "swap",
  variable: "--auth-inter",
});

const spaceMono = Space_Mono({
  subsets: ["latin"],
  weight: ["400", "700"],
  display: "swap",
  variable: "--auth-space-mono",
});

const unbounded = Unbounded({
  subsets: ["latin"],
  weight: ["400", "700", "800", "900"],
  display: "swap",
  variable: "--auth-unbounded",
});

const CAPTIONS: Record<string, string> = {
  "/login": "Welcome back — your blueprints are exactly where you left them.",
  "/register": "Turn your next idea into a shipped product blueprint.",
  "/forgot-password": "Security first. We'll get you back in safely.",
  "/reset-password": "Almost there. Choose a new password to finish up.",
};

const DEFAULT_CAPTION = "Plan, design, and ship — powered by AI agents.";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const caption = CAPTIONS[pathname ?? ""] ?? DEFAULT_CAPTION;

  return (
    <div
      data-auth
      className={`${styles.shell} ${inter.variable} ${spaceMono.variable} ${unbounded.variable}`}
    >
      <div className={styles.card}>
        <div className={styles.left}>{children}</div>

        <aside className={styles.right} aria-hidden="true">
          <div className={styles.illustration}>
            <span className={styles.illustrationBadge}>✦ AI-powered planning</span>

            <div className={styles.illustrationCaption}>
              <LazyMotion features={domAnimation}>
                <AnimatePresence mode="wait">
                  <m.p
                    key={pathname}
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -8 }}
                    transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  >
                    {caption}
                  </m.p>
                </AnimatePresence>
              </LazyMotion>
              <div className={styles.illustrationControls}>
                <div className={styles.dots}>
                  <span className={styles.dot} />
                  <span className={`${styles.dot} ${styles.dotActive}`} />
                  <span className={styles.dot} />
                </div>
                <div className={styles.arrows}>
                  <span className={styles.arrowBtn}>←</span>
                  <span className={styles.arrowBtn}>→</span>
                </div>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
