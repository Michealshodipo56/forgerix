"use client";

import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { RobotHead } from "./icons";
import { Reveal, Magnetic, motionStyles } from "./motion";
import styles from "./landing.module.css";

export function FinalCTA() {
  return (
    <section className={styles.ctaSection}>
      <div className={styles.container}>
        <Reveal variant="fade">
          <div className={`${styles.ctaBanner} ${motionStyles.ctaAlive}`}>
            <div className={styles.ctaGlow} />
            <div className={styles.ctaLines} />

            <div className={`${styles.ctaRobot} ${motionStyles.ctaRobotFloat}`}>
              <RobotHead />
            </div>

            <div className={styles.ctaContent}>
              <h2 className={styles.ctaTitle}>
                Build better products.
                <br />
                Start with a better plan.
              </h2>
              <Magnetic strength={0.2}>
                <Link
                  href="/dashboard"
                  className={`${styles.gradientBtn} ${styles.gradientBtnLg} ${motionStyles.motionBtn} ${motionStyles.motionBtnGlow}`}
                >
                  Start Free Planning <ArrowRight size={18} />
                </Link>
              </Magnetic>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
