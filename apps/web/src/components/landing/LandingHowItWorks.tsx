"use client";

import { Lightbulb, Search, FileCode, RefreshCw, Package, Play } from "lucide-react";
import { m } from "framer-motion";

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
          <div className={styles.howTimelineContainer}>
            <div className={styles.howBeamLine} />
            <div className={styles.howStepsRow}>
              {steps.map((step, idx) => {
                const Icon = step.icon;
                return (
                  <m.div
                    key={step.num}
                    className={styles.howStepNodeItem}
                    initial={{ opacity: 0, y: 24, scale: 0.9 }}
                    whileInView={{ opacity: 1, y: 0, scale: 1 }}
                    viewport={{ once: true, amount: 0.2 }}
                    transition={{ duration: 0.45, delay: idx * 0.1 }}
                    whileHover={{ y: -6, scale: 1.05 }}
                  >
                    <div className={styles.howOrbWrapper}>
                      <div className={styles.howOrbGlow} />
                      <div className={styles.howOrbCircle}>
                        <Icon size={22} className={styles.howOrbIcon} />
                      </div>
                    </div>
                    <span className={styles.howStepNum}>{step.num}</span>
                    <h3 className={styles.howStepTitle}>{step.title}</h3>
                    <p className={styles.howStepDesc}>{step.desc}</p>
                  </m.div>
                );
              })}
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
