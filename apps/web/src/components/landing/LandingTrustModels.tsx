"use client";

import Link from "next/link";
import { Star, ArrowUpRight, Calendar, Plus } from "lucide-react";

import { Reveal } from "./Reveal";
import styles from "./sections.module.css";

function ClaudeLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="#d97706">
      <circle cx="12" cy="12" r="3.5" />
      <path
        d="M12 2v3.5M12 18.5V22M2 12h3.5M18.5 12H22M4.93 4.93l2.47 2.47M16.6 16.6l2.47 2.47M4.93 19.07l2.47-2.47M16.6 7.4l2.47-2.47"
        stroke="#d97706"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </svg>
  );
}

function GptLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path
        d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 16a6 6 0 1 1 0-12 6 6 0 0 1 0 12z"
        fill="#059669"
      />
      <circle cx="12" cy="12" r="2.5" fill="#059669" />
    </svg>
  );
}

function GeminiLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <defs>
        <linearGradient id="gemini-grad-logo" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#2563eb" />
          <stop offset="50%" stopColor="#7c3aed" />
          <stop offset="100%" stopColor="#db2777" />
        </linearGradient>
      </defs>
      <path
        d="M12 0C12 6.627 6.627 12 0 12C6.627 12 12 17.373 12 24C12 17.373 17.373 12 24 12C17.373 12 12 6.627 12 0Z"
        fill="url(#gemini-grad-logo)"
      />
    </svg>
  );
}

function OpenRouterLogo() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#18181b" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M7 17L17 7M17 7H9M17 7V15" />
    </svg>
  );
}

function DeepSeekLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <path
        d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"
        stroke="#2563eb"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MistralLogo() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
      <rect x="2" y="3" width="4.5" height="4.5" rx="1" fill="#ea580c" />
      <rect x="17.5" y="3" width="4.5" height="4.5" rx="1" fill="#ea580c" />
      <rect x="2" y="9.75" width="4.5" height="4.5" rx="1" fill="#ea580c" />
      <rect x="9.75" y="9.75" width="4.5" height="4.5" rx="1" fill="#ea580c" />
      <rect x="17.5" y="9.75" width="4.5" height="4.5" rx="1" fill="#ea580c" />
      <rect x="2" y="16.5" width="4.5" height="4.5" rx="1" fill="#ea580c" />
      <rect x="17.5" y="16.5" width="4.5" height="4.5" rx="1" fill="#ea580c" />
    </svg>
  );
}

const models = [
  { name: "Claude", logo: <ClaudeLogo /> },
  { name: "GPT-4o", logo: <GptLogo /> },
  { name: "Gemini", logo: <GeminiLogo />, customClass: styles.geminiText },
  { name: "GROQ", logo: null, customClass: styles.groqText },
  { name: "OpenRouter", logo: <OpenRouterLogo /> },
  { name: "DeepSeek", logo: <DeepSeekLogo />, customClass: styles.deepseekText },
  { name: "Mistral", logo: <MistralLogo /> },
  { name: "More", logo: <Plus size={14} color="#6366f1" strokeWidth={3} />, customClass: styles.moreText },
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
            <span className={styles.modelsCardTag}>WORKS WITH THE BEST MODELS</span>
            <div className={styles.modelsGrid}>
              {models.map((m) => (
                <div key={m.name} className={styles.modelChip}>
                  {m.logo && <span className={styles.modelLogo}>{m.logo}</span>}
                  <span className={`${styles.modelName} ${m.customClass || ""}`}>{m.name}</span>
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

