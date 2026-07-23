"use client";

import { Reveal } from "./Reveal";
import styles from "./landing.module.css";

export function LandingWordmark() {
  return (
    <section className={styles.wordmark} aria-label="PromptForge">
      <Reveal variant="fade" className={styles.wordmarkInner}>
        <p className={styles.wordmarkText} aria-hidden>
          promptforge
        </p>
        <span className={styles.wordmarkSrOnly}>PromptForge</span>
      </Reveal>
    </section>
  );
}
