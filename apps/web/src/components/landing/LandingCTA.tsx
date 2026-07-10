"use client";

import Link from "next/link";

import { Reveal } from "./Reveal";
import { Tilt } from "./Tilt";
import styles from "./landing.module.css";

export function LandingCTA() {
  return (
    <section className={styles.ctaBandSection}>
      <Reveal variant="scale">
        <Tilt max={4}>
          <div className={styles.ctaBand} data-cursor-hover>
            <div className={styles.ctaBandGlow} />
            <div className={styles.ctaBandSheen} />

            <span className={styles.ctaBandIndex}>◇ START / 00</span>

            <div className={styles.ctaBandBody}>
              <span className={styles.sectionEyebrow}>GET STARTED</span>
              <h2 className={styles.ctaBandTitle}>
                READY TO FORGE YOUR
                <br />
                <span className={styles.purpleText}>DIGITAL BLUEPRINT?</span>
              </h2>
              <p className={styles.ctaBandDesc}>
                ONE IDEA IN. A COMPLETE, VALIDATED PLAN OUT — IN MINUTES.
              </p>

              <div className={styles.ctaBandActions}>
                <Link href="/register" className={styles.btnHero}>
                  <span className={styles.btnStar}>✦</span> START FREE
                </Link>
                <Link href="/login" className={styles.btnSecondary}>
                  SIGN IN{" "}
                  <span className={styles.btnSecondaryArrow}>↗</span>
                </Link>
              </div>
            </div>

            <span className={`${styles.ctaBandSpark} ${styles.ctaBandSpark1}`}>
              ✦
            </span>
            <span className={`${styles.ctaBandSpark} ${styles.ctaBandSpark2}`}>
              ✦
            </span>
          </div>
        </Tilt>
      </Reveal>
    </section>
  );
}
