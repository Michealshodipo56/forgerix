import { AppEntryLink as Link } from "../AppEntryLink";

import styles from "../landing.module.css";

const tiers = [
  {
    name: "FREE",
    price: "$0",
    period: "forever",
    height: 42,
    offset: 0,
    href: "/register",
    cta: "START",
  },
  {
    name: "PRO",
    price: "$29",
    period: "/mo",
    height: 72,
    offset: -24,
    href: "/register",
    cta: "GET PRO",
    highlight: true,
  },
  {
    name: "TEAM",
    price: "$79",
    period: "/mo",
    height: 58,
    offset: -8,
    href: "/register",
    cta: "CONTACT",
  },
];

export function PricingTierVisual() {
  return (
    <div className={styles.pricingVisual} aria-hidden>
      <svg viewBox="0 0 600 280" className={styles.pricingSvg} preserveAspectRatio="xMidYMid meet">
        <path
          d="M 60 220 Q 300 80 540 220"
          fill="none"
          className={styles.pricingArc}
        />
        <path
          d="M 60 220 L 540 220"
          className={styles.pricingBaseline}
        />
      </svg>

      <div className={styles.pricingTiers}>
        {tiers.map((tier) => (
          <div
            key={tier.name}
            className={`${styles.pricingPillar} ${tier.highlight ? styles.pricingPillarHighlight : ""}`}
            style={{
              height: `${tier.height}%`,
              marginTop: `${tier.offset}px`,
            }}
          >
            <div className={styles.pricingPillarGlass}>
              <span className={styles.pricingPillarName}>{tier.name}</span>
              <span className={styles.pricingPillarPrice}>{tier.price}</span>
              <span className={styles.pricingPillarPeriod}>{tier.period}</span>
              <Link href={tier.href} className={styles.pricingPillarCta} tabIndex={-1}>
                {tier.cta} ↗
              </Link>
            </div>
          </div>
        ))}
      </div>

      <span className={`${styles.floatLabel} ${styles.flPricing1}`}>UNLIMITED PROJECTS</span>
      <span className={`${styles.floatLabel} ${styles.flPricing2}`}>FULL PIPELINE</span>
      <span className={`${styles.floatLabel} ${styles.flPricing3}`}>TEAM WORKSPACES</span>
    </div>
  );
}
