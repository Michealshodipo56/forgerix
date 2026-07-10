"use client";

import styles from "../landing.module.css";

const tiers = [
  { label: "FREE", height: 28, opacity: 0.35 },
  { label: "PRO", height: 62, opacity: 0.7, accent: true },
  { label: "TEAM", height: 48, opacity: 0.5 },
];

export function PricingSpectrum() {
  return (
    <div className={styles.spectrumStage} aria-hidden>
      <div className={styles.spectrumGlow} />
      <div className={styles.spectrumChart}>
        {tiers.map((tier) => (
          <div key={tier.label} className={styles.spectrumBarWrap}>
            <div
              className={`${styles.spectrumBar} ${
                tier.accent ? styles.spectrumBarAccent : ""
              }`}
              style={{
                height: `${tier.height}%`,
                opacity: tier.opacity,
              }}
            />
            <span className={styles.spectrumBarLabel}>{tier.label}</span>
          </div>
        ))}
      </div>

      <svg
        className={styles.spectrumCurve}
        viewBox="0 0 300 120"
        preserveAspectRatio="none"
      >
        <path
          className={styles.spectrumPath}
          d="M 0 100 Q 75 80, 150 45 T 300 15"
          fill="none"
          stroke="rgba(91,66,243,0.35)"
          strokeWidth="1"
        />
        <path
          className={styles.spectrumPathFlow}
          d="M 0 100 Q 75 80, 150 45 T 300 15"
          fill="none"
          stroke="rgba(91,66,243,0.7)"
          strokeWidth="1.5"
          strokeDasharray="6 10"
        />
      </svg>

      <span className={`${styles.floatLabel} ${styles.spectrumFloat1}`}>
        USAGE
      </span>
      <span className={`${styles.floatLabel} ${styles.spectrumFloat2}`}>
        SCALE
      </span>
    </div>
  );
}
