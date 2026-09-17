"use client";

import {
  Sparkles,
  CheckCircle2,
  Clock,
  FileText,
  Cpu,
  Database,
  Webhook,
  MapPin,
  Terminal,
  Plus,
  Share2,
  MoreHorizontal,
  ArrowUpRight,
  Check,
} from "lucide-react";
import { useState } from "react";

import { AppEntryLink as Link } from "./AppEntryLink";
import { Reveal } from "./Reveal";
import styles from "./sections.module.css";

const hubPoints = [
  "Real-time project workspace",
  "Organized document library",
  "Version history & changes",
  "Team collaboration",
  "Secure & private by default",
];

const mockDocs = [
  { name: "PRD Document", file: "prd.md", icon: FileText, color: "#6366f1" },
  { name: "Architecture", file: "architecture.md", icon: Cpu, color: "#8b5cf6" },
  { name: "Database Schema", file: "schema.sql", icon: Database, color: "#3b82f6" },
  { name: "API Specification", file: "openapi.json", icon: Webhook, color: "#059669" },
  { name: "Roadmap", file: "roadmap.md", icon: MapPin, color: "#d97706" },
  { name: "Cursor Prompts", file: "prompts.md", icon: Terminal, color: "#ec4899" },
];

const progressSteps = [
  { name: "Analysis", status: "Completed", color: "#059669" },
  { name: "Document Generation", status: "Completed", color: "#059669" },
  { name: "Review & Refine", status: "In Progress", color: "#5b42f3" },
  { name: "Export", status: "Pending", color: "#94a3b8" },
];

export function LandingDashboard() {
  const [activeTab, setActiveTab] = useState("Overview");

  return (
    <section className={styles.saasSection} id="workspace">
      <div className={styles.saasLayout}>
        {/* Left side copy */}
        <Reveal variant="left" className={styles.saasCopy}>
          <span className={styles.eyebrow}>YOUR CENTRAL HUB</span>
          <h2 className={styles.saasTitle}>
            Everything in one <br />
            beautiful <span className={styles.titleAccent}>workspace</span>
          </h2>
          <p className={styles.saasLead}>
            Manage projects, collaborate with your team, and keep every document organized.
          </p>

          <ul className={styles.hubChecklist}>
            {hubPoints.map((pt) => (
              <li key={pt}>
                <span className={styles.hubCheckIcon}>
                  <Check size={12} strokeWidth={3} />
                </span>
                {pt}
              </li>
            ))}
          </ul>

          <div className={styles.hubCtaWrap}>
            <Link href="/register" className={styles.hubCtaBtn}>
              EXPLORE WORKSPACE
            </Link>
          </div>
        </Reveal>

        {/* Right side mockup card */}
        <Reveal variant="right" delay={100} className={styles.saasVisual}>
          <div className={styles.hubMockupCard} data-cursor-hover>
            {/* Top header bar */}
            <div className={styles.hubMockupHeader}>
              <div className={styles.hubMockupTitleRow}>
                <div className={styles.hubMockupLogo}>
                  <Sparkles size={14} color="#5b42f3" />
                  <span>PromptForge</span>
                </div>
                <div className={styles.hubMockupProjectBadge}>
                  <strong>SaaS Billing Platform</strong>
                  <span className={styles.hubActiveTag}>Active</span>
                </div>
                <div className={styles.hubMockupActions}>
                  <div className={styles.hubAvatars}>
                    <span className={styles.hubAvatar}>A</span>
                    <span className={styles.hubAvatar}>B</span>
                  </div>
                  <button type="button" className={styles.hubShareBtn}>
                    <Share2 size={11} /> Share
                  </button>
                  <button type="button" className={styles.hubMoreBtn}>
                    <MoreHorizontal size={14} />
                  </button>
                </div>
              </div>

              {/* Tabs */}
              <div className={styles.hubMockupNavTabs}>
                {["Overview", "Documents", "Agents", "Activity"].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    className={activeTab === tab ? styles.hubTabActive : styles.hubTab}
                    onClick={() => setActiveTab(tab)}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {/* Content body split */}
            <div className={styles.hubMockupBody}>
              {/* Left docs grid */}
              <div className={styles.hubMockupDocsGrid}>
                {mockDocs.map((doc) => {
                  const Icon = doc.icon;
                  return (
                    <div key={doc.name} className={styles.hubDocItem}>
                      <div className={styles.hubDocIcon} style={{ color: doc.color }}>
                        <Icon size={14} />
                      </div>
                      <div>
                        <div className={styles.hubDocName}>{doc.name}</div>
                        <div className={styles.hubDocFile}>{doc.file}</div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Right progress sidebar */}
              <div className={styles.hubMockupProgressPanel}>
                <div className={styles.hubProgressTitle}>Project Progress</div>
                <div className={styles.hubProgressPercent}>87%</div>
                <div className={styles.hubProgressBar}>
                  <div className={styles.hubProgressFill} style={{ width: "87%" }} />
                </div>

                <div className={styles.hubProgressSteps}>
                  {progressSteps.map((s) => (
                    <div key={s.name} className={styles.hubProgressStepRow}>
                      <span className={styles.hubStepDot} style={{ background: s.color }} />
                      <div className={styles.hubStepText}>
                        <div className={styles.hubStepName}>{s.name}</div>
                        <div className={styles.hubStepStatus} style={{ color: s.color }}>
                          {s.status}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
