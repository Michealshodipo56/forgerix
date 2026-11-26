import React from "react";

import styles from "./layout.module.css";

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div data-auth className={styles.shell}>
      <div className={styles.card}>
        <div className={styles.left}>{children}</div>
        <aside
          className={styles.right}
          aria-label="From idea to engineering blueprint"
        >
          <div className={styles.illustration}>
            <div className={styles.panelTop}>
              <span className={styles.wordmark}>THE FORGE / 01</span>
              <span className={styles.edition}>IDEA → BLUEPRINT</span>
            </div>
            <div className={styles.artwork} aria-hidden="true">
              <div className={styles.preview}>
                <div className={styles.previewTop}>
                  <span>✦</span>
                  <span>PROJECT / ORBIT</span>
                  <span>01 — 04</span>
                </div>
                <div className={styles.previewIdea}>
                  <small>01 / THE INPUT</small>
                  <strong>A place for teams to build together.</strong>
                </div>
                <div className={styles.previewRow}>
                  <span>02</span> Product requirements <span>↗</span>
                </div>
                <div className={styles.previewRow}>
                  <span>03</span> System architecture <span>↗</span>
                </div>
                <div className={styles.previewRow}>
                  <span>04</span> Implementation roadmap <span>↗</span>
                </div>
                <div className={styles.previewEnd}>
                  THE IDEA, MADE BUILDABLE <span>✦</span>
                </div>
              </div>
            </div>
            <div className={styles.panelCopy}>
              <span className={styles.eyebrow}>
                WHERE IDEAS MEET ENGINEERING
              </span>
              <h2>
                Start with an idea.
                <br />
                <em>Leave with a plan.</em>
              </h2>
              <p>
                Bring your next project into focus with connected requirements,
                architecture, and implementation guidance.
              </p>
            </div>
            <div className={styles.panelFooter}>
              <span>THE FORGE / ENGINEERING IN CONTEXT</span>
              <span aria-hidden="true">✦</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
