"use client";

import styles from "./landing.module.css";
import { Reveal } from "./Reveal";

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
