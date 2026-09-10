"use client";

import {
  Sparkles,
  Bot,
  Database,
  Cpu,
  Layout,
  Server,
  ShieldCheck,
  Package,
  Code2,
  TestTube2,
} from "lucide-react";
import { m } from "framer-motion";

import { Reveal } from "./Reveal";
import styles from "./sections.module.css";

const agentsList = [
  { name: "Planner", role: "Project Planning", icon: Bot },
  { name: "Analyst", role: "Business Analysis", icon: Sparkles },
  { name: "QA", role: "Testing Strategy", icon: TestTube2 },
  { name: "Product", role: "Product Strategy", icon: Layout },
  { name: "Architect", role: "System Architecture", icon: Cpu },
  { name: "Exporter", role: "Packaging & Export", icon: Package },
  { name: "Reviewer", role: "Quality & Review", icon: ShieldCheck },
  { name: "Database", role: "Data Modeling", icon: Database },
  { name: "Frontend", role: "UI/UX Planning", icon: Layout },
  { name: "Backend", role: "API & Services", icon: Code2 },
  { name: "DevOps", role: "Deployment Plan", icon: Server },
];

function agentPosition(index: number, total: number) {
  const angle = ((index / total) * 360 - 90) * (Math.PI / 180);
  const radius = 38;
  const x = 50 + Math.cos(angle) * radius;
  const y = 50 + Math.sin(angle) * radius;
  return {
    left: `${x}%`,
    top: `${y}%`,
  };
}

export function LandingFeatures() {
  return (
    <section className={styles.saasSection} id="agents">
      <div className={styles.saasLayout}>
        <Reveal variant="left" className={styles.saasCopy}>
          <span className={styles.eyebrow}>THE POWER BEHIND PROMPTFORGE</span>
          <h2 className={styles.saasTitle}>
            11 AI agents working together{" "}
            <span className={styles.titleAccent}>for you</span>
          </h2>
          <p className={styles.saasLead}>
            Each agent is a specialist. Together, they cover everything from planning to deployment.
          </p>
          <div className={styles.agentsBtnWrap}>
            <a href="#agents" className={styles.agentsBtn}>
              MEET THE AGENTS
            </a>
          </div>
        </Reveal>

        <Reveal variant="right" delay={100} className={styles.saasVisual}>
          <div className={styles.agentsNetworkContainer}>
            <svg className={styles.agentsSvgSpokes} viewBox="0 0 400 360" fill="none">
              <line x1="200" y1="180" x2="140" y2="50" stroke="#8b5cf6" strokeWidth="1" strokeDasharray="3 3" opacity="0.4" />
              <line x1="200" y1="180" x2="300" y2="60" stroke="#8b5cf6" strokeWidth="1" strokeDasharray="3 3" opacity="0.4" />
              <line x1="200" y1="180" x2="350" y2="130" stroke="#8b5cf6" strokeWidth="1" strokeDasharray="3 3" opacity="0.4" />
              <line x1="200" y1="180" x2="320" y2="230" stroke="#8b5cf6" strokeWidth="1" strokeDasharray="3 3" opacity="0.4" />
              <line x1="200" y1="180" x2="200" y2="280" stroke="#8b5cf6" strokeWidth="1" strokeDasharray="3 3" opacity="0.4" />
              <line x1="200" y1="180" x2="80" y2="230" stroke="#8b5cf6" strokeWidth="1" strokeDasharray="3 3" opacity="0.4" />
              <line x1="200" y1="180" x2="50" y2="130" stroke="#8b5cf6" strokeWidth="1" strokeDasharray="3 3" opacity="0.4" />
            </svg>

            <div className={styles.agentsCenterHub}>
              <div className={styles.agentsLogoPulse} />
              <Sparkles size={24} color="#fff" />
            </div>

            {agentsList.map((ag, i) => {
              const Icon = ag.icon;
              const pos = agentPosition(i, agentsList.length);
              return (
                <div
                  key={ag.name}
                  className={styles.agentNodeAnchor}
                  style={{ left: pos.left, top: pos.top }}
                >
                  <m.div
                    className={styles.agentNodeCard}
                    animate={{ y: [0, -4, 0] }}
                    transition={{
                      duration: 3 + i * 0.4,
                      repeat: Infinity,
                      repeatType: "reverse",
                      ease: "easeInOut",
                      delay: i * 0.15,
                    }}
                  >
                    <div className={styles.agentNodeIcon}>
                      <Icon size={12} />
                    </div>
                    <div>
                      <div className={styles.agentNodeName}>{ag.name}</div>
                      <div className={styles.agentNodeRole}>{ag.role}</div>
                    </div>
                  </m.div>
                </div>
              );
            })}
          </div>
        </Reveal>
      </div>
    </section>
  );
}
