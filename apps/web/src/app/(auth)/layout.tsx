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
            <div className={styles.artwork} aria-hidden="true" />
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
