import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { RobotHead } from "./icons";
import styles from "./landing.module.css";

export function FinalCTA() {
  return (
    <section className={styles.ctaSection}>
      <div className={styles.container}>
        <div className={styles.ctaBanner}>
          <div className={styles.ctaGlow} />
          <div className={styles.ctaLines} />

          <div className={styles.ctaRobot}>
            <RobotHead />
          </div>

          <div className={styles.ctaContent}>
            <h2 className={styles.ctaTitle}>
              Build better products.
              <br />
              Start with a better plan.
            </h2>
            <Link
              href="/dashboard"
              className={`${styles.gradientBtn} ${styles.gradientBtnLg}`}
            >
              Start Free Planning <ArrowRight size={18} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
