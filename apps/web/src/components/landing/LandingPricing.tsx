"use client";

import { Check, Sparkles } from "lucide-react";
import Link from "next/link";

import { Reveal } from "./Reveal";
import { Tilt } from "./Tilt";
import styles from "./landing.module.css";

const plans = [
  {
    name: "FREE",
    price: "$0",
    period: "/ forever",
    desc: "For exploring your first idea.",
    cta: "START FREE",
    href: "/register",
    features: [
      "3 projects",
      "Core blueprint agents",
      "PRD + architecture docs",
      "Markdown export",
    ],
  },
  {
    name: "PRO",
    price: "$29",
    period: "/ month",
    desc: "For builders shipping real products.",
    cta: "GET PRO",
    href: "/register",
    featured: true,
    features: [
      "Unlimited projects",
      "All 11 specialized agents",
      "Cursor-ready prompt export",
      "Security & scalability review",
      "Priority generation queue",
    ],
  },
  {
    name: "TEAM",
    price: "$79",
    period: "/ month",
    desc: "For teams planning together.",
    cta: "CONTACT SALES",
    href: "/register",
    features: [
      "Everything in Pro",
      "5 team seats included",
      "Shared workspace & history",
      "SSO & role permissions",
      "Dedicated support",
    ],
  },
];

export function LandingPricing() {
  return (
    <section id="pricing" className={styles.section}>
      <div className={styles.sectionAmbient} aria-hidden />

      <div className={styles.sectionHead}>
        <Reveal variant="up">
          <span className={styles.sectionIndex}>◇ 03 — PLANS</span>
          <span className={styles.sectionEyebrow}>PRICING</span>
          <h2 className={styles.sectionTitle}>
            SCALE AS <span className={styles.purpleText}>YOU GROW</span>
          </h2>
          <p className={styles.sectionLead}>
            Start free, upgrade when your ideas outgrow the plan. No credit card
            required to begin.
          </p>
        </Reveal>
      </div>

      <div className={styles.pricingGrid}>
        {plans.map((plan, i) => (
          <Reveal key={plan.name} variant="up" delay={i * 110}>
            <Tilt max={4}>
              <article
                className={`${styles.planCard} ${
                  plan.featured ? styles.planCardFeatured : ""
                }`}
                data-cursor-hover
              >
                {plan.featured && (
                  <span className={styles.planBadge}>
                    <Sparkles size={11} strokeWidth={2} /> MOST POPULAR
                  </span>
                )}

                <div className={styles.planHead}>
                  <span className={styles.planName}>{plan.name}</span>
                  <p className={styles.planDesc}>{plan.desc}</p>
                </div>

                <div className={styles.planPriceRow}>
                  <span className={styles.planPrice}>{plan.price}</span>
                  <span className={styles.planPeriod}>{plan.period}</span>
                </div>

                <ul className={styles.planFeatures}>
                  {plan.features.map((f) => (
                    <li key={f} className={styles.planFeature}>
                      <span className={styles.planCheck}>
                        <Check size={12} strokeWidth={3} />
                      </span>
                      {f}
                    </li>
                  ))}
                </ul>

                <Link
                  href={plan.href}
                  className={
                    plan.featured ? styles.planCtaPrimary : styles.planCtaGhost
                  }
                >
                  {plan.cta}
                </Link>
              </article>
            </Tilt>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
