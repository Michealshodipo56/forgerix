"use client";

import { Check, Sparkles } from "lucide-react";
import Link from "next/link";

import { CardHover } from "./CardHover";
import { Reveal } from "./Reveal";
import { RevealItem, RevealStagger } from "./RevealStagger";
import styles from "./sections.module.css";

const plans = [
  {
    name: "Free",
    price: "$0",
    period: "forever",
    desc: "For exploring your first idea.",
    cta: "Start free",
    href: "/register",
    features: [
      "3 projects",
      "Core blueprint agents",
      "PRD + architecture docs",
      "Markdown export",
    ],
  },
  {
    name: "Pro",
    price: "$29",
    period: "/ month",
    desc: "For builders shipping real products.",
    cta: "Get Pro",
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
    name: "Team",
    price: "$79",
    period: "/ month",
    desc: "For teams planning together.",
    cta: "Contact sales",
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
      <div className={`${styles.glow} ${styles.glowRight}`} aria-hidden />

      <Reveal className={styles.pricingHead}>
        <span className={styles.index}>◇ 04 — Plans</span>
        <span className={styles.eyebrow}>Pricing</span>
        <h2 className={styles.title}>
          Scale as <span className={styles.titleAccent}>you grow</span>
        </h2>
        <p className={styles.lead}>
          Start free, upgrade when your ideas outgrow the plan. No credit card
          required to begin.
        </p>
      </Reveal>

      <RevealStagger className={styles.pricingGrid} stagger={0.08}>
        {plans.map((plan) => {
          const card = (
            <article
              className={`${styles.priceCard} ${
                plan.featured ? styles.priceFeatured : ""
              }`}
              data-cursor-hover
            >
              {plan.featured && (
                <span className={styles.priceBadge}>
                  <Sparkles size={11} /> Most popular
                </span>
              )}
              <span className={styles.priceTier}>{plan.name}</span>
              <div className={styles.priceAmount}>{plan.price}</div>
              <div className={styles.pricePeriod}>{plan.period}</div>
              <p className={styles.priceBlurb}>{plan.desc}</p>
              <ul className={styles.priceList}>
                {plan.features.map((f) => (
                  <li key={f}>
                    <span className={styles.priceCheck}>
                      <Check size={11} strokeWidth={3} />
                    </span>
                    {f}
                  </li>
                ))}
              </ul>
              <Link
                href={plan.href}
                className={
                  plan.featured
                    ? `${styles.priceBtn} ${styles.priceBtnPrimary}`
                    : `${styles.priceBtn} ${styles.priceBtnGhost}`
                }
              >
                {plan.cta}
              </Link>
            </article>
          );

          return (
            <RevealItem key={plan.name}>
              {plan.featured ? <CardHover max={2.5}>{card}</CardHover> : card}
            </RevealItem>
          );
        })}
      </RevealStagger>
    </section>
  );
}
