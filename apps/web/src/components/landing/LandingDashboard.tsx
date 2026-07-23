"use client";

import {
  LayoutDashboard,
  FolderKanban,
  FileText,
  Sparkles,
  CheckCircle2,
  ArrowUpRight,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { CardHover } from "./CardHover";
import { Counter } from "./Counter";
import { Reveal } from "./Reveal";
import { RevealItem, RevealStagger } from "./RevealStagger";
import styles from "./sections.module.css";

const tabs = ["Overview", "Documents", "Generate"] as const;

const docRows = [
  { name: "Product Requirements", status: "Complete", progress: 100 },
  { name: "System Architecture", status: "Complete", progress: 100 },
  { name: "Database Schema", status: "Complete", progress: 100 },
  { name: "API Specification", status: "In progress", progress: 72 },
];

export function LandingDashboard() {
  const [activeTab, setActiveTab] = useState<(typeof tabs)[number]>("Overview");

  return (
    <section className={styles.section} id="platform">
      <RevealStagger className={styles.sectionIntro} stagger={0.08}>
        <RevealItem>
          <span className={styles.index}>◇ 00 — Platform</span>
        </RevealItem>
        <RevealItem>
          <span className={styles.eyebrow}>Live workspace</span>
        </RevealItem>
        <RevealItem>
          <h2 className={styles.title}>
            Your{" "}
            <span className={styles.titlePhrase}>
              command <span className={styles.titleAccent}>center</span>
            </span>
          </h2>
        </RevealItem>
        <RevealItem>
          <p className={styles.lead}>
            Projects, documents, and AI generation in one glass workspace —
            built for builders who plan before they ship.
          </p>
        </RevealItem>
      </RevealStagger>

      <Reveal delay={320} variant="scale">
        <CardHover>
          <div className={styles.dashboardShell} data-cursor-hover>
            <div className={styles.dashboardChrome}>
            <div className={styles.dashboardDots}>
              <span /><span /><span />
            </div>
              <span className={styles.dashboardUrl}>app.promptforge.io / projects</span>
              <Link href="/register" className={styles.dashboardLaunch}>
                Open app <ArrowUpRight size={14} />
              </Link>
            </div>

            <div className={styles.dashboardBody}>
              <aside className={styles.dashboardAside}>
                <div className={styles.dashboardLogo}>
                  <Sparkles size={16} />
                  PromptForge
                </div>
                {[
                  { icon: LayoutDashboard, label: "Dashboard", active: true },
                  { icon: FolderKanban, label: "Projects" },
                  { icon: FileText, label: "Documents" },
                ].map(({ icon: Icon, label, active }) => (
                  <div
                    key={label}
                    className={`${styles.dashboardNavItem} ${active ? styles.dashboardNavActive : ""}`}
                  >
                    <Icon size={15} />
                    {label}
                  </div>
                ))}
                <div className={styles.dashboardUsage}>
                  <span>Generation quota</span>
                  <div className={styles.dashboardUsageBar}>
                    <div className={styles.dashboardUsageFill} />
                  </div>
                </div>
              </aside>

              <div className={styles.dashboardMain}>
                <div className={styles.dashboardTabs}>
                  {tabs.map((tab) => (
                    <button
                      key={tab}
                      type="button"
                      className={`${styles.dashboardTab} ${activeTab === tab ? styles.dashboardTabActive : ""}`}
                      onClick={() => setActiveTab(tab)}
                    >
                      {tab}
                    </button>
                  ))}
                </div>

                {activeTab === "Overview" && (
                  <div className={styles.dashboardGrid}>
                    {[
                      { label: "Active projects", value: "12" },
                      { label: "Documents", value: "84" },
                      { label: "Agents run", value: "11" },
                      { label: "Avg. time", value: "4.2m" },
                    ].map((stat) => (
                      <div key={stat.label} className={styles.dashboardStat}>
                        <div className={styles.dashboardStatValue}>
                          <Counter value={stat.value} />
                        </div>
                        <div className={styles.dashboardStatLabel}>{stat.label}</div>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === "Documents" && (
                  <div className={styles.dashboardTable}>
                    {docRows.map((row) => (
                      <div key={row.name} className={styles.dashboardRow}>
                        <span>{row.name}</span>
                        <span className={styles.dashboardRowStatus}>{row.status}</span>
                        <div className={styles.dashboardRowBar}>
                          <div style={{ width: `${row.progress}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === "Generate" && (
                  <div className={styles.dashboardGenerate}>
                    <div className={styles.dashboardGeneratePulse} />
                    <CheckCircle2 size={28} className={styles.dashboardGenerateIcon} />
                    <p>11 agents orchestrating your blueprint…</p>
                    <span>PRD → Architecture → API → Cursor prompts</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </CardHover>
      </Reveal>
    </section>
  );
}
