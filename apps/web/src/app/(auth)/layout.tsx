"use client";

import { FileText, Layers, Check, Sparkles } from "lucide-react";
import { usePathname } from "next/navigation";
import React from "react";

import styles from "./layout.module.css";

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
    <div data-auth className={styles.shell}>
      <div className={styles.card}>
        <div className={styles.left}>{children}</div>

        <aside className={styles.right} aria-label="Product blueprint preview">
          <div className={styles.illustration}>
            <span className={styles.illustrationBadge}><Sparkles size={14} /> AI-POWERED PLANNING</span>
            <div className={styles.intro}>
              <h2>A clear plan.<br />A stronger start.</h2>
              <p>Turn your ideas into structured product blueprints, ready for what comes next.</p>
            </div>
            <div className={styles.preview}>
              <div className={styles.previewHeader}><Layers size={22} /><div><strong>Your product blueprint</strong><span>One idea. A connected plan.</span></div></div>
              <div className={styles.prompt}><span>THE IDEA</span><p>A workspace that brings your team’s projects, tasks, and decisions together.</p></div>
              {[["Product requirements", "Define what matters and why."], ["Architecture & design", "Give your idea a solid foundation."], ["Implementation plan", "Break the work into clear next steps."]].map(([title, detail]) => <div className={styles.deliverable} key={title}><FileText size={18} /><div><strong>{title}</strong><span>{detail}</span></div><Check size={15} /></div>)}
              <div className={styles.previewFooter}>FROM FIRST THOUGHT TO NEXT STEP</div>
            </div>
            <div className={styles.panelFooter}>{caption}</div>
          </div>
        </aside>
      </div>
    </div>
  );
}

