"use client";

import { Lightbulb, Search, FileCode, RefreshCw, Package, Play } from "lucide-react";

import { Reveal } from "./Reveal";
import styles from "./sections.module.css";

const steps = [
  {
    num: "1",
    icon: Lightbulb,
    title: "Your Idea",
    desc: "Describe your project in plain English",
  },
  {
    num: "2",
    icon: Search,
    title: "AI Analysis",
    desc: "We analyze goals, scope & requirements",
  },
  {
    num: "3",
    icon: FileCode,
    title: "Generate Docs",
    desc: "Our agents create structured documents",
  },
  {
    num: "4",
    icon: RefreshCw,
    title: "Review & Refine",
    desc: "Tweak, regenerate or add more details",
  },
  {
    num: "5",
    icon: Package,
    title: "Export & Build",
    desc: "Download everything and start building",
  },
];

export function LandingHowItWorks() {
  return (
    <section className={styles.saasSection} id="how-it-works">
      <div className={styles.saasLayout}>
        <Reveal variant="left" className={styles.saasCopy}>
          <span className={styles.eyebrow}>HOW IT WORKS</span>
          <h2 className={styles.saasTitle}>
            From idea to production-ready{" "}
            <span className={styles.titleAccent}>blueprint</span>
          </h2>
          <p className={styles.saasLead}>
            Our AI agents collaborate in a structured pipeline to turn your description into
            everything you need to build and launch.
          </p>
          <div className={styles.howDemoBtnWrap}>
            <button type="button" className={styles.howDemoBtn}>
              WATCH DEMO{" "}
              <span className={styles.playIcon}>
                <Play size={10} fill="currentColor" />
              </span>
            </button>
          </div>
        </Reveal>

        <Reveal variant="right" delay={100} className={styles.saasVisual}>
          <div className={styles.howStepsRow}>
            {steps.map((step) => {
              const Icon = step.icon;
              return (
                <div key={step.num} className={styles.howStepCard}>
                  <div
                    className={
                      step.num === "3"
                        ? `${styles.howStepIconBox} ${styles.howStepIconActive}`
                        : styles.howStepIconBox
                    }
                  >
                    <Icon size={18} />
                    <span className={styles.howStepNum}>{step.num}</span>
                  </div>
                  <h3 className={styles.howStepTitle}>{step.title}</h3>
                  <p className={styles.howStepDesc}>{step.desc}</p>
                </div>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
