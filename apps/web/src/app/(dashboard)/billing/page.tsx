"use client";

import { motion } from "framer-motion";
import {
  Calendar,
  Layers,
  Sparkles,
  Download,
  Check,
  MoreHorizontal,
  Headphones,
  Zap,
  Globe,
  Database,
  Cpu,
  FileText,
  Server,
} from "lucide-react";
import React, { useState } from "react";

import { useToast } from "@/components/feedback/Toast";

import styles from "./page.module.css";

export default function BillingPage() {
  const { toast } = useToast();
  const [activeTab, setActiveTab] = useState<
    "overview" | "subscription" | "payment" | "invoices" | "usage"
  >("overview");

  // Usage stats data
  const usageItems = [
    {
      title: "AI Generations",
      val: "324 of 2,000",
      pct: 16.2,
      icon: Sparkles,
    },
    {
      title: "Documents Generated",
      val: "48 of 500",
      pct: 9.6,
      icon: FileText,
    },
    {
      title: "Storage",
      val: "2.4 of 10 GB",
      pct: 24,
      icon: Database,
    },
    {
      title: "API Requests",
      val: "1,250 of 10,000",
      pct: 12.5,
      icon: Server,
    },
  ];

  // Invoices list data
  const invoices = [
    {
      date: "May 7, 2025",
      plan: "Pro Plan - Monthly",
      amount: "$49.00",
      status: "Paid",
    },
    {
      date: "Apr 7, 2025",
      plan: "Pro Plan - Monthly",
      amount: "$49.00",
      status: "Paid",
    },
    {
      date: "Mar 7, 2025",
      plan: "Pro Plan - Monthly",
      amount: "$49.00",
      status: "Paid",
    },
  ];

  // Plan includes features
  const planIncludes = [
    {
      title: "Unlimited Projects",
      sub: "Create as many as you need",
      icon: Layers,
    },
    {
      title: "All AI Models",
      sub: "Access to all premium models",
      icon: Sparkles,
    },
    {
      title: "Export Everything",
      sub: "Export in multiple formats",
      icon: Download,
    },
    {
      title: "Priority Support",
      sub: "Faster response times",
      icon: Headphones,
    },
  ];

  return (
    <div className={styles.container}>

      {/* ── 1. Hero Header Banner ── */}
      <motion.div
        className={styles.heroBanner}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className={styles.heroContent}>
          <h1 className={styles.heroTitle}>Billing</h1>
          <p className={styles.heroSubtitle}>
            Manage your subscription, payment methods and invoices.
          </p>
        </div>

        {/* 3D Glass Pedestal Graphic with Dollar Coin */}
        <div className={styles.heroGraphicWrapper}>
          <svg
            viewBox="0 0 340 150"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            className={styles.heroSvgBg}
          >
            <defs>
              <radialGradient id="coinHaloGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#a855f7" stopOpacity="0.4" />
                <stop offset="100%" stopColor="#5b42f3" stopOpacity="0" />
              </radialGradient>

              <linearGradient id="pedestalGlass" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
                <stop offset="100%" stopColor="#e8e0ff" stopOpacity="0.4" />
              </linearGradient>

              <filter id="coinShadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="10" stdDeviation="12" floodColor="#5b42f3" floodOpacity="0.35" />
              </filter>
            </defs>

            {/* Glowing Light Ring & Ground Ellipse */}
            <ellipse cx="240" cy="110" rx="80" ry="16" fill="url(#coinHaloGlow)" filter="blur(8px)" />
            <ellipse cx="240" cy="104" rx="60" ry="12" fill="url(#pedestalGlass)" stroke="rgba(91,66,243,0.3)" strokeWidth="1.5" />
            <ellipse cx="240" cy="94" rx="42" ry="8" fill="#ffffff" fillOpacity="0.7" stroke="rgba(168,85,247,0.4)" strokeWidth="1.5" />

            {/* Floating Glass Dollar Coin Container */}
            <g transform="translate(240, 68)" filter="url(#coinShadow)">
              {/* Outer Translucent Ring */}
              <circle cx="0" cy="0" r="32" fill="rgba(255,255,255,0.85)" stroke="rgba(168,85,247,0.6)" strokeWidth="2" />
              <circle cx="0" cy="0" r="26" fill="linear-gradient(135deg, #7c3aed, #5b42f3)" fillOpacity="0.15" />

              {/* Central Glowing Coin Disc */}
              <circle cx="0" cy="0" r="22" fill="#5b42f3" />

              {/* Dollar Symbol */}
              <text
                x="0"
                y="7"
                textAnchor="middle"
                fill="#ffffff"
                fontSize="22"
                fontWeight="800"
                fontFamily="var(--auth-unbounded, sans-serif)"
              >
                $
              </text>
            </g>

            {/* Sparkle Accent Stars */}
            <g fill="#7c3aed" opacity="0.6">
              <path d="M 170 30 L 171 33 L 174 34 L 171 35 L 170 38 L 169 35 L 166 34 L 169 33 Z" />
              <path d="M 310 45 L 311 48 L 314 49 L 311 50 L 310 53 L 309 50 L 306 49 L 309 48 Z" />
            </g>
          </svg>
        </div>
      </motion.div>

      {/* ── 2. Tabs Navigation Bar ── */}
      <div className={styles.tabsBar}>
        {[
          { id: "overview", label: "Overview" },
          { id: "subscription", label: "Subscription" },
          { id: "payment", label: "Payment Methods" },
          { id: "invoices", label: "Invoices" },
          { id: "usage", label: "Usage" },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`${styles.tabBtn} ${activeTab === tab.id ? styles.tabBtnActive : ""}`}
            onClick={() => setActiveTab(tab.id as any)}
          >
            {tab.label}
            {activeTab === tab.id && <motion.div layoutId="tabIndicator" className={styles.tabIndicator} />}
          </button>
        ))}
      </div>

      {/* ── 3. Main Grid Layout ── */}
      <div className={styles.mainGrid}>

        {/* LEFT COLUMN */}
        <div className={styles.leftCol}>

          {/* Current Plan Card */}
          <motion.div
            className={styles.currentPlanCard}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.1 }}
          >
            <div className={styles.planTopRow}>
              <div className={styles.planTitleBox}>
                <div className={styles.planHeaderTitleRow}>
                  <h2 className={styles.planName}>Pro Plan</h2>
                  <span className={styles.activeBadge}>Active</span>
                </div>
                <p className={styles.planDesc}>
                  Everything in Free, plus unlimited projects, advanced models, and priority support.
                </p>
              </div>

              <div className={styles.planPricingBox}>
                <div style={{ display: "flex", alignItems: "baseline", gap: 4 }}>
                  <span className={styles.priceAmount}>$49</span>
                  <span className={styles.priceSub}>/mo</span>
                </div>
                <span className={styles.priceSub}>Billed monthly</span>
                <div className={styles.billingDateRow}>
                  <Calendar size={12} />
                  <span>Next billing date <strong>June 7, 2025</strong></span>
                </div>
              </div>
            </div>

            <button
              type="button"
              className={styles.managePlanBtn}
              onClick={() =>
                toast({ title: "Opening Stripe subscription portal..." })
              }
            >
              <span>Manage Plan</span>
            </button>

            {/* Your Plan Includes Grid */}
            <div className={styles.planIncludesSection}>
              <h3 className={styles.includesTitle}>Your Plan Includes</h3>

              <div className={styles.includesGrid}>
                {planIncludes.map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.title} className={styles.includeItemCard}>
                      <div className={styles.includeIconBox}>
                        <Icon size={16} />
                      </div>
                      <div className={styles.includeTextGroup}>
                        <span className={styles.includeTitle}>{item.title}</span>
                        <span className={styles.includeSub}>{item.sub}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </motion.div>

          {/* Row of 2 Cards: Usage This Month & Recent Invoices */}
          <div className={styles.cardsRow}>

            {/* Usage Card */}
            <motion.div
              className={styles.sectionCard}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.15 }}
            >
              <div className={styles.cardHeaderRow}>
                <div className={styles.cardHeaderLeft}>
                  <h3 className={styles.cardHeaderTitle}>Usage This Month</h3>
                  <p className={styles.cardHeaderSub}>Resets on Jun 1, 2025</p>
                </div>
                <a href="#usage" className={styles.viewDetailsLink} onClick={(e) => { e.preventDefault(); setActiveTab("usage"); }}>
                  View Usage Details
                </a>
              </div>

              <div className={styles.usageList}>
                {usageItems.map((u) => {
                  const Icon = u.icon;
                  return (
                    <div key={u.title} className={styles.usageItem}>
                      <div className={styles.usageLabelRow}>
                        <div className={styles.usageItemTitle}>
                          <div className={styles.usageItemIcon}>
                            <Icon size={13} />
                          </div>
                          <span>{u.title}</span>
                        </div>
                        <span className={styles.usageValueText}>{u.val}</span>
                      </div>
                      <div className={styles.track}>
                        <div className={styles.barFill} style={{ width: `${u.pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </motion.div>

            {/* Invoices Card */}
            <motion.div
              className={styles.sectionCard}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.2 }}
            >
              <div className={styles.cardHeaderRow}>
                <div className={styles.cardHeaderLeft}>
                  <h3 className={styles.cardHeaderTitle}>Recent Invoices</h3>
                </div>
                <a href="#invoices" className={styles.viewDetailsLink} onClick={(e) => { e.preventDefault(); setActiveTab("invoices"); }}>
                  View All Invoices
                </a>
              </div>

              <div className={styles.invoicesList}>
                {invoices.map((inv) => (
                  <div key={inv.date} className={styles.invoiceItemRow}>
                    <div className={styles.invoiceInfoGroup}>
                      <span className={styles.invoiceDate}>{inv.date}</span>
                      <span className={styles.invoicePlanLabel}>{inv.plan}</span>
                    </div>

                    <div className={styles.invoiceRightGroup}>
                      <span className={styles.invoiceAmount}>{inv.amount}</span>
                      <span className={styles.paidBadge}>{inv.status}</span>
                      <button
                        type="button"
                        className={styles.downloadIconBtn}
                        title="Download Invoice PDF"
                        onClick={() =>
                          toast({ title: `Downloading invoice for ${inv.date}...` })
                        }
                      >
                        <Download size={13} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </motion.div>
          </div>

          {/* Bottom Banner: "Unlock more with PromptForge Pro" */}
          <motion.div
            className={styles.promoBanner}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.25 }}
          >
            <div className={styles.promoLeftGroup}>
              <div className={styles.promoGraphicCircle}>
                <Zap size={24} />
              </div>

              <div className={styles.promoTextGroup}>
                <h3 className={styles.promoTitle}>Unlock more with PromptForge Pro</h3>
                <p className={styles.promoSub}>
                  Get the most out of your projects with advanced features and priority access.
                </p>

                <div className={styles.promoChecksGrid}>
                  <div className={styles.promoCheckItem}>
                    <Check size={13} color="#5b42f3" />
                    <span>Access to all premium AI models</span>
                  </div>
                  <div className={styles.promoCheckItem}>
                    <Check size={13} color="#5b42f3" />
                    <span>Team collaboration</span>
                  </div>
                  <div className={styles.promoCheckItem}>
                    <Check size={13} color="#5b42f3" />
                    <span>Advanced export options</span>
                  </div>
                  <div className={styles.promoCheckItem}>
                    <Check size={13} color="#5b42f3" />
                    <span>Priority support</span>
                  </div>
                </div>
              </div>
            </div>

            <button
              type="button"
              className={styles.upgradePlanBtn}
              onClick={() =>
                toast({ title: "Opening plan selection..." })
              }
            >
              <span>Upgrade Your Plan</span>
            </button>
          </motion.div>

        </div>

        {/* RIGHT SIDEBAR COLUMN */}
        <div className={styles.rightCol}>

          {/* Card 1: Payment Summary */}
          <motion.div
            className={styles.sidebarCard}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.15 }}
          >
            <h3 className={styles.sidebarCardTitle}>Payment Summary</h3>

            <div className={styles.summaryTable}>
              <div className={styles.summaryRow}>
                <span>Plan</span>
                <span className={styles.summaryVal}>Pro Plan</span>
              </div>
              <div className={styles.summaryRow}>
                <span>Billing Period</span>
                <span className={styles.summaryVal}>Monthly</span>
              </div>
              <div className={styles.summaryRow}>
                <span>Amount</span>
                <span className={styles.summaryVal}>$49.00</span>
              </div>
              <div className={styles.summaryRow}>
                <span>Taxes</span>
                <span className={styles.summaryVal}>$0.00</span>
              </div>

              <div className={styles.divider} />

              <div className={styles.totalRow}>
                <span>Total</span>
                <span className={styles.totalPrice}>$49.00 USD</span>
              </div>
            </div>

            <button
              type="button"
              className={styles.updatePaymentBtn}
              onClick={() =>
                toast({ title: "Opening secure payment portal..." })
              }
            >
              <span>Update Payment Method</span>
            </button>
          </motion.div>

          {/* Card 2: Payment Method */}
          <motion.div
            className={styles.sidebarCard}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2 }}
          >
            <h3 className={styles.sidebarCardTitle}>Payment Method</h3>

            <div className={styles.cardMethodBox}>
              <div className={styles.visaBadgeGroup}>
                <div className={styles.visaIconBox}>VISA</div>
                <div className={styles.cardTextGroup}>
                  <span className={styles.cardName}>Visa ending in 4242</span>
                  <span className={styles.cardExp}>Expires 09/27</span>
                </div>
              </div>

              <button type="button" className={styles.moreOptionsBtn} title="More Options">
                <MoreHorizontal size={16} />
              </button>
            </div>
          </motion.div>

          {/* Card 3: Billing Information */}
          <motion.div
            className={styles.sidebarCard}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.25 }}
          >
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <h3 className={styles.sidebarCardTitle}>Billing Information</h3>
              <button
                type="button"
                className={styles.editInfoBtn}
                onClick={() =>
                  toast({ title: "Billing information editor coming soon" })
                }
              >
                Edit
              </button>
            </div>

            <div className={styles.infoAddressGroup}>
              <span className={styles.infoName}>Michael Shodipo</span>
              <span>michael@example.com</span>
              <span>12, Yaba College Street</span>
              <span>Yaba, Lagos 101212</span>
              <span>Nigeria</span>
            </div>
          </motion.div>

          {/* Card 4: Need Help? */}
          <motion.div
            className={styles.sidebarCard}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.3 }}
          >
            <h3 className={styles.sidebarCardTitle}>Need Help?</h3>
            <p style={{ fontSize: 12, color: "#64748b", margin: 0, lineHeight: 1.45 }}>
              Our support team is here to help you with any billing questions.
            </p>

            <button
              type="button"
              className={styles.supportBtn}
              onClick={() =>
                toast({ title: "Opening support chat..." })
              }
            >
              <Headphones size={15} color="#5b42f3" />
              <span>Contact Support</span>
            </button>
          </motion.div>

        </div>
      </div>
    </div>
  );
}