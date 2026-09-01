"use client";

import { Check, Sparkles } from "lucide-react";
import Link from "next/link";

import { Reveal } from "./Reveal";
import { RevealItem, RevealStagger } from "./RevealStagger";
import styles from "./sections.module.css";

const plans = [
  {
    name: "Free",
    price: "$0",
    period: "/mo",
    desc: "For getting started",
    cta: "GET STARTED",
    href: "/register",
    featured: false,
    features: [
      "1 Project",
      "3 AI Generations",
      "Basic Templates",
      "Community Support",
    ],
  },
  {
    name: "Pro",
    price: "$19",
    period: "/mo",
    desc: "For individual builders",
    cta: "START PRO TRIAL",
    href: "/register",
    featured: false,
    features: [
      "Unlimited Projects",
      "Unlimited Generations",
      "All Templates",
      "Export All Formats",
      "Priority Support",
    ],
  },
  {
    name: "Team",
    price: "$49",
    period: "/mo",
    desc: "For growing teams",
    cta: "START TEAM TRIAL",
    href: "/register",
    featured: true,
    badge: "Most Popular",
    features: [
      "Everything in Pro",
      "Team Workspace",
      "Collaboration Tools",
      "Revision History",
      "Advanced Permissions",
    ],
  },
  {
    name: "Enterprise",
    price: "Custom",
    period: "",
    desc: "For large organizations",
    cta: "TALK TO SALES",
    href: "mailto:sales@promptforge.app",
    featured: false,
    features: [
      "Everything in Team",
      "SSO & SAML",
      "Custom Integrations",
      "Dedicated Support",
      "SLA & Compliance",
    ],
  },
];

export function LandingPricing() {
  return (
    <section id="pricing" className={styles.section}>
      <Reveal className={styles.pricingHeadCenter}>
        <span className={styles.eyebrow}>SIMPLE, TRANSPARENT PRICING</span>
        <h2 className={styles.title}>
          Choose the plan that&apos;s right for you
        </h2>
      </Reveal>

      <RevealStagger className={styles.pricingFourGrid} stagger={0.06}>
        {plans.map((plan) => (
          <RevealItem key={plan.name}>
            <div
              className={`${styles.newPriceCard} ${
                plan.featured ? styles.newPriceFeatured : ""
              }`}
              data-cursor-hover
            >
              {plan.badge && (
                <div className={styles.newPriceBadge}>
                  <Sparkles size={10} /> {plan.badge}
                </div>
              )}
              <div className={styles.newPriceTier}>{plan.name}</div>
              <div className={styles.newPriceAmountRow}>
                <span className={styles.newPriceAmount}>{plan.price}</span>
                <span className={styles.newPricePeriod}>{plan.period}</span>
              </div>
              <div className={styles.newPriceBlurb}>{plan.desc}</div>

              <ul className={styles.newPriceList}>
                {plan.features.map((f) => (
                  <li key={f}>
                    <span className={styles.newPriceCheck}>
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
                    ? `${styles.newPriceBtn} ${styles.newPriceBtnPrimary}`
                    : `${styles.newPriceBtn} ${styles.newPriceBtnGhost}`
                }
              >
                {plan.cta}
              </Link>
            </div>
          </RevealItem>
        ))}
      </RevealStagger>
    </section>
  );
}
