"use client";

import Link from "next/link";
import { Star, ArrowUpRight, Calendar } from "lucide-react";

import { Reveal } from "./Reveal";
import styles from "./sections.module.css";

const models = [
  { name: "Claude" },
  { name: "GPT-4o" },
  { name: "Gemini" },
  { name: "GROQ" },
  { name: "OpenRouter" },
  { name: "DeepSeek" },
  { name: "Mistral" },
  { name: "+ More" },
];

export function LandingTrustModels() {
  return (
    <section className={`${styles.section} ${styles.sectionAlt}`} id="trust">
      <div className={styles.trustGrid}>
        <Reveal variant="left" className={styles.trustLeft}>
          <h2 className={styles.title}>
            Built for modern teams and solo{" "}
            <span className={styles.titleAccent}>founders</span>
          </h2>
          <p className={styles.lead}>
            Thousands of developers, founders, and product teams trust PromptForge to plan and
            build better.
          </p>

          <div className={styles.trustSocialProof}>
            <div className={styles.trustAvatars}>
              <span className={styles.trustAvatar}>A</span>
              <span className={styles.trustAvatar}>B</span>
              <span className={styles.trustAvatar}>C</span>
              <span className={styles.trustAvatar}>D</span>
            </div>
            <div>
              <div className={styles.trustCount}>Join 2,500+ builders</div>
              <div className={styles.trustStars}>
                {[...Array(5)].map((_, i) => (
                  <Star key={i} size={11} fill="#eab308" color="#eab308" />
                ))}
              </div>
            </div>
          </div>
        </Reveal>

        <Reveal className={styles.trustMiddle}>
          <div className={styles.modelsCard}>
            <span className={styles.modelsCardTag}>WORKS WITH OUR BEST MODELS.</span>
            <div className={styles.modelsGrid}>
              {models.map((m) => (
                <div key={m.name} className={styles.modelChip}>
                  <span className={styles.modelName}>{m.name}</span>
                </div>
              ))}
            </div>
          </div>
        </Reveal>

        <Reveal variant="right" delay={100} className={styles.trustRight}>
          <div className={styles.readyCtaCard}>
            <h3 className={styles.readyCtaTitle}>Ready to forge your next big project?</h3>
            <p className={styles.readyCtaSub}>Start for free. No credit card required.</p>
            <div className={styles.readyCtaButtons}>
              <Link href="/register" className={styles.readyPrimaryBtn}>
                START FOR FREE <ArrowUpRight size={13} />
              </Link>
              <button type="button" className={styles.readySecondaryBtn}>
                <Calendar size={12} /> Book a demo
              </button>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
