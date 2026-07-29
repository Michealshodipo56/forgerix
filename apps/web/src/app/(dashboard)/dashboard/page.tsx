"use client";

import { motion, AnimatePresence } from "framer-motion";
import type { Variants } from "framer-motion";
import {
  Plus,
  Folder,
  Clock,
  CheckCircle2,
  Loader2,
  XCircle,
  LayoutGrid,
  List,
  Sparkles,
  Search,
  SlidersHorizontal,
  ChevronRight,
  Bot,
  ArrowUpRight,
  X,
  TrendingUp,
  Activity,
  MessageSquareText,
  Globe,
} from "lucide-react";
import Link from "next/link";
import React, { useState, useMemo } from "react";

import styles from "./page.module.css";

// ── Types ────────────────────────────────────────────────────────────────────
type ProjectStatus = "draft" | "generating" | "completed" | "failed";

interface Project {
  id: string;
  subId: string;
  title: string;
  description: string;
  status: ProjectStatus;
  statusText: string;
  progress: number;
  scaleTarget: "Starter" | "Medium" | "Enterprise";
  generationCount: number;
  techStack: string[];
  aiModel?: string;
  updatedAt: string;
}

// ── Status Config ────────────────────────────────────────────────────────────
const STATUS_MAP: Record<
  ProjectStatus,
  {
    label: string;
    dotClass: string;
    badgeClass: string;
    icon: React.ReactNode;
  }
> = {
  draft: {
    label: "Draft",
    dotClass: styles.dotDraft,
    badgeClass: styles.badgeDraft,
    icon: <Folder size={11} />,
  },
  generating: {
    label: "Generating",
    dotClass: styles.dotGenerating,
    badgeClass: styles.badgeGenerating,
    icon: <Loader2 size={11} className={styles.spinIcon} />,
  },
  completed: {
    label: "Active",
    dotClass: styles.dotCompleted,
    badgeClass: styles.badgeCompleted,
    icon: <CheckCircle2 size={11} />,
  },
  failed: {
    label: "Error",
    dotClass: styles.dotFailed,
    badgeClass: styles.badgeFailed,
    icon: <XCircle size={11} />,
  },
};

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

// ── Initial Mock Data ────────────────────────────────────────────────────────
const INITIAL_PROJECTS: Project[] = [
  {
    id: "1",
    subId: "ID: PA-882",
    title: "Project Alpha",
    description: "Autonomous multi-agent system for continuous PRD generation & API schema synthesis.",
    status: "completed",
    statusText: "Blueprint Complete",
    progress: 100,
    scaleTarget: "Enterprise",
    generationCount: 4,
    techStack: ["GPT-4o", "React", "Python"],
    aiModel: "GPT-4o",
    updatedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "2",
    subId: "ID: ES-104",
    title: "EcoStream",
    description: "Real-time IoT telemetry processing engine with predictive load balancing.",
    status: "generating",
    statusText: "Generating Architecture...",
    progress: 68,
    scaleTarget: "Medium",
    generationCount: 2,
    techStack: ["Claude 3.5", "PostgreSQL", "FastAPI"],
    aiModel: "Claude 3.5 Sonnet",
    updatedAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
  },
  {
    id: "3",
    subId: "ID: QP-992",
    title: "QuantumPay",
    description: "Decentralized payment orchestrator supporting cross-chain micro-settlements.",
    status: "draft",
    statusText: "Awaiting Requirements",
    progress: 15,
    scaleTarget: "Starter",
    generationCount: 0,
    techStack: ["No AI Model Selected"],
    updatedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "4",
    subId: "ID: HS-309",
    title: "HyperScale CRM",
    description: "B2B sales automation engine with automated lead scoring and email pipeline.",
    status: "completed",
    statusText: "Export Ready",
    progress: 100,
    scaleTarget: "Enterprise",
    generationCount: 5,
    techStack: ["GPT-4o", "Next.js", "Supabase"],
    aiModel: "GPT-4o",
    updatedAt: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: "5",
    subId: "ID: NF-712",
    title: "NeuralFlow Pipeline",
    description: "High-throughput vector indexing pipeline with dynamic embeddings cache.",
    status: "generating",
    statusText: "Synthesizing Schema...",
    progress: 42,
    scaleTarget: "Medium",
    generationCount: 1,
    techStack: ["Claude 3.5", "Rust", "VectorDB"],
    aiModel: "Claude 3.5 Sonnet",
    updatedAt: new Date(Date.now() - 1 * 60 * 1000).toISOString(),
  },
];

// ── Preset Constants for Quick Launcher & Domains ───────────────────────────
const PROMPT_EXAMPLES = [
  "Design a SaaS billing system",
  "Build a multi-tenant API",
  "Architect a real-time chat backend",
  "Generate microservices telemetry",
];

const DOMAINS = [
  { label: "FinTech", color: "#059669" },
  { label: "HealthTech", color: "#0284c7" },
  { label: "EdTech", color: "#7c3aed" },
  { label: "E-Commerce", color: "#d97706" },
  { label: "DevTools", color: "#5b42f3" },
];

// ── Motion Animation Variants ───────────────────────────────────────────────
const containerVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.06,
    },
  },
};

const itemVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: { duration: 0.35, ease: "easeOut" },
  },
};

// ── Component ───────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const [projects, setProjects] = useState<Project[]>(INITIAL_PROJECTS);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [promptIdx, setPromptIdx] = useState<number>(0);
  const [activeDomain, setActiveDomain] = useState<string>("DevTools");

  // New Project Form State
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newModel, setNewModel] = useState("GPT-4o");
  const [newScale, setNewScale] = useState<"Starter" | "Medium" | "Enterprise">("Medium");

  // Filtering Logic
  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      const matchesSearch =
        p.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.techStack.some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && (p.status === "completed" || p.status === "generating")) ||
        p.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [projects, searchQuery, statusFilter]);

  // KPI Calculations
  const activeCount = projects.filter((p) => p.status === "completed" || p.status === "generating").length;
  const totalGenerations = projects.reduce((acc, p) => acc + p.generationCount, 0);

  // Create Project Handler
  const handleCreateProject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) return;

    const newProject: Project = {
      id: String(Date.now()),
      subId: `ID: PF-${Math.floor(100 + Math.random() * 900)}`,
      title: newTitle,
      description: newDescription || "Newly initialized AI architecture workspace.",
      status: "generating",
      statusText: "Synthesizing Requirements...",
      progress: 25,
      scaleTarget: newScale,
      generationCount: 1,
      techStack: [newModel, "Next.js", "TypeScript"],
      aiModel: newModel,
      updatedAt: new Date().toISOString(),
    };

    setProjects([newProject, ...projects]);
    setNewTitle("");
    setNewDescription("");
    setIsModalOpen(false);
  };

  return (
    <div className={styles.dashboardContainer}>
      {/* Hidden button trigger for layout sidebar button integration */}
      <button
        id="initialize-project-btn"
        style={{ display: "none" }}
        onClick={() => setIsModalOpen(true)}
      />

      {/* KPI Stats Bar */}
      <motion.div
        className={styles.kpiGrid}
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Spans 2 columns: Line Chart Widget replacing Active Workspaces & Blueprints Complete */}
        <motion.div className={styles.chartCard} variants={itemVariants}>
          <div className={styles.chartHeader}>
            <div className={styles.chartTitleBox}>
              <div className={styles.kpiIconWrapper}>
                <Activity size={16} />
              </div>
              <span className={styles.chartLabel}>Workspace & Blueprint Velocity</span>
            </div>
            <div className={styles.chartBadge}>
              <TrendingUp size={12} />
              <span>+18% overall</span>
            </div>
          </div>

          <div className={styles.chartMetrics}>
            <div className={styles.chartMetricItem}>
              <span className={styles.chartMetricVal}>{activeCount}</span>
              <span className={styles.chartMetricLabel}>
                <span className={styles.chartDotPurple} /> Active Workspaces
              </span>
            </div>
            <div className={styles.chartMetricItem}>
              <span className={styles.chartMetricVal}>
                {projects.filter((p) => p.status === "completed").length}
              </span>
              <span className={styles.chartMetricLabel}>
                <span className={styles.chartDotEmerald} /> Completed Blueprints
              </span>
            </div>
          </div>

          {/* SVG Smooth Animated Moving Line Chart */}
          <div className={styles.chartSvgWrapper}>
            <svg viewBox="0 0 400 60" preserveAspectRatio="none" className={styles.chartSvg}>
              <defs>
                <linearGradient id="purpleAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#5b42f3" stopOpacity="0.25" />
                  <stop offset="100%" stopColor="#5b42f3" stopOpacity="0.0" />
                </linearGradient>
                <linearGradient id="purpleStrokeGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#5b42f3" />
                  <stop offset="100%" stopColor="#8b5cf6" />
                </linearGradient>
              </defs>

              {/* Area Fill for Primary Line */}
              <path
                d="M 0,50 Q 60,35 120,40 T 240,20 T 360,15 L 400,10 L 400,60 L 0,60 Z"
                fill="url(#purpleAreaGrad)"
              />

              {/* Moving Dash Secondary Line (Completed Blueprints - Emerald) */}
              <path
                d="M 0,55 Q 60,48 120,45 T 240,32 T 360,25 L 400,20"
                fill="none"
                stroke="#059669"
                strokeWidth="2"
                className={styles.movingDashEmerald}
              />

              {/* Animated Moving Primary Line (Workspaces - Purple Gradient) */}
              <path
                d="M 0,50 Q 60,35 120,40 T 240,20 T 360,15 L 400,10"
                fill="none"
                stroke="url(#purpleStrokeGrad)"
                strokeWidth="2.5"
                strokeLinecap="round"
                className={styles.movingPathPurple}
              />

              {/* Data points with pulsing glow */}
              <circle cx="120" cy="40" r="3.5" fill="#5b42f3" stroke="#ffffff" strokeWidth="1.5" />
              <circle cx="240" cy="20" r="3.5" fill="#5b42f3" stroke="#ffffff" strokeWidth="1.5" />
              <circle cx="360" cy="15" r="3.5" fill="#5b42f3" stroke="#ffffff" strokeWidth="1.5" />
              <circle cx="400" cy="10" className={styles.movingPulseDot} fill="#6c5ce7" stroke="#ffffff" strokeWidth="2" />

              <circle cx="240" cy="32" r="3" fill="#059669" stroke="#ffffff" strokeWidth="1" />
              <circle cx="400" cy="20" r="3" fill="#059669" stroke="#ffffff" strokeWidth="1" />
            </svg>
          </div>
        </motion.div>

        {/* Card 3: Quick Prompt Launcher Widget */}
        <motion.div className={styles.topWidgetCard} variants={itemVariants}>
          <div className={styles.topWidgetHeader}>
            <div className={styles.topWidgetTitleBox}>
              <div className={styles.kpiIconWrapper}>
                <MessageSquareText size={15} />
              </div>
              <span className={styles.topWidgetLabel}>Quick Prompt</span>
            </div>
            <button
              type="button"
              className={styles.promptCycleBtnTop}
              onClick={() => setPromptIdx((i) => (i + 1) % PROMPT_EXAMPLES.length)}
              aria-label="Cycle prompt idea"
              title="Next prompt idea"
            >
              <ChevronRight size={14} />
            </button>
          </div>

          <div className={styles.quickPromptBoxTop}>
            <p className={styles.quickPromptTextTop}>{PROMPT_EXAMPLES[promptIdx]}</p>
          </div>

          <button
            type="button"
            className={styles.launchPromptBtnTop}
            onClick={() => setIsModalOpen(true)}
          >
            <Sparkles size={13} />
            <span>Launch with AI</span>
          </button>
        </motion.div>

        {/* Card 4: Domain Focus Widget (matches design of Quick Prompt Card) */}
        <motion.div className={styles.topWidgetCard} variants={itemVariants}>
          <div className={styles.topWidgetHeader}>
            <div className={styles.topWidgetTitleBox}>
              <div className={styles.kpiIconWrapper}>
                <Globe size={15} />
              </div>
              <span className={styles.topWidgetLabel}>Domain Focus</span>
            </div>
            <button
              type="button"
              className={styles.promptCycleBtnTop}
              onClick={() => {
                const currentIdx = DOMAINS.findIndex((d) => d.label === activeDomain);
                const nextIdx = (currentIdx + 1) % DOMAINS.length;
                setActiveDomain(DOMAINS[nextIdx].label);
              }}
              aria-label="Cycle domain focus"
              title="Next domain focus"
            >
              <ChevronRight size={14} />
            </button>
          </div>

          <div className={styles.quickPromptBoxTop}>
            <p className={styles.quickPromptTextTop}>{activeDomain}</p>
          </div>

          <button
            type="button"
            className={styles.launchPromptBtnTop}
            onClick={() => {
              setSearchQuery(activeDomain === "DevTools" ? "" : activeDomain);
            }}
          >
            <Search size={13} />
            <span>find domain</span>
          </button>
        </motion.div>
      </motion.div>

      {/* Hero Title & Main Workspace Section Header */}
      <div className={styles.sectionHeader}>
        <div>
          <div className={styles.titleBadge}>
            <Sparkles size={13} className={styles.sparkleIcon} />
            <span>AI Architecture Engine</span>
          </div>
          <h1 className={styles.mainTitle}>Active Workspaces</h1>
          <p className={styles.mainSubtitle}>
            Manage and monitor your AI architecture projects. Select a project to view detailed blueprints or initialize a new prompt analysis sequence.
          </p>
        </div>

        {/* View Layout Switcher (Grid / List) */}
        <div className={styles.viewToggleGroup}>
          <button
            type="button"
            className={`${styles.viewBtn} ${viewMode === "grid" ? styles.viewBtnActive : ""}`}
            onClick={() => setViewMode("grid")}
            aria-label="Grid View"
          >
            <LayoutGrid size={17} />
          </button>
          <button
            type="button"
            className={`${styles.viewBtn} ${viewMode === "list" ? styles.viewBtnActive : ""}`}
            onClick={() => setViewMode("list")}
            aria-label="List View"
          >
            <List size={17} />
          </button>
        </div>
      </div>

      {/* Interactive Controls Bar: Search & Status Filters */}
      <div className={styles.controlsBar}>
        <div className={styles.searchWrapper}>
          <Search size={15} className={styles.searchIcon} />
          <input
            type="text"
            placeholder="Filter projects by title, stack, or description..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className={styles.filterInput}
          />
          {searchQuery && (
            <button
              type="button"
              className={styles.clearSearchBtn}
              onClick={() => setSearchQuery("")}
            >
              <X size={13} />
            </button>
          )}
        </div>

        <div className={styles.filterPills}>
          <SlidersHorizontal size={14} className={styles.filterIcon} />
          {[
            { id: "all", label: "All Projects" },
            { id: "active", label: "Active" },
            { id: "generating", label: "Generating" },
            { id: "draft", label: "Drafts" },
            { id: "completed", label: "Completed" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              className={`${styles.filterPill} ${statusFilter === tab.id ? styles.filterPillActive : ""}`}
              onClick={() => setStatusFilter(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Projects Display: GRID or LIST */}
      {viewMode === "grid" ? (
        <motion.div
          className={styles.projectsGrid}
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {filteredProjects.map((project) => {
            const status = STATUS_MAP[project.status];
            return (
              <motion.div key={project.id} variants={itemVariants}>
                <Link
                  href={`/dashboard/projects/${project.id}`}
                  className={styles.cardLink}
                >
                  <div className={styles.projectCard}>
                    {/* Card Header Row */}
                    <div className={styles.cardHeaderRow}>
                      <div className={styles.cardTitleBox}>
                        <div className={styles.projectIconBadge}>
                          <Bot size={18} />
                        </div>
                        <div>
                          <h3 className={styles.cardTitle}>{project.title}</h3>
                          <span className={styles.cardSubId}>{project.subId}</span>
                        </div>
                      </div>

                      {/* Status Badge */}
                      <div className={status.badgeClass}>
                        <span className={status.dotClass} />
                        <span className={styles.badgeText}>{status.label}</span>
                      </div>
                    </div>

                    <p className={styles.cardDesc}>{project.description}</p>

                    {/* Progress Bar Section */}
                    <div className={styles.progressContainer}>
                      <div className={styles.progressLabelRow}>
                        <span className={styles.progressStatusText}>
                          Status: <strong>{project.statusText}</strong>
                        </span>
                        <span className={styles.progressPercent}>{project.progress}%</span>
                      </div>

                      <div className={styles.track}>
                        <div
                          className={`${styles.barFill} ${
                            project.status === "generating"
                              ? styles.barFillGenerating
                              : project.status === "completed"
                                ? styles.barFillCompleted
                                : styles.barFillDraft
                          }`}
                          style={{ width: `${project.progress}%` }}
                        >
                          {project.status === "generating" && (
                            <div className={styles.barShimmer} />
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Tech Stack Pills */}
                    <div className={styles.techRow}>
                      {project.techStack.map((tech) => (
                        <span key={tech} className={styles.techTag}>
                          <Sparkles size={10} className={styles.techSparkle} />
                          {tech}
                        </span>
                      ))}
                    </div>

                    {/* Card Footer Info */}
                    <div className={styles.cardFooter}>
                      <span className={styles.footerItem}>
                        <Clock size={12} />
                        {timeAgo(project.updatedAt)}
                      </span>
                      <span className={styles.footerItem}>
                        {project.generationCount} gen{project.generationCount !== 1 ? "s" : ""}
                      </span>
                      <div className={styles.openBtnHint}>
                        <span>Open</span>
                        <ArrowUpRight size={13} />
                      </div>
                    </div>
                  </div>
                </Link>
              </motion.div>
            );
          })}

          {/* Action Card: + Initialize Project */}
          <motion.div variants={itemVariants}>
            <div
              className={styles.initCard}
              onClick={() => setIsModalOpen(true)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") setIsModalOpen(true);
              }}
            >
              <div className={styles.initIconCircle}>
                <Plus size={24} />
              </div>
              <h3 className={styles.initTitle}>Initialize Project</h3>
              <p className={styles.initSub}>Open AI Idea Analysis</p>
            </div>
          </motion.div>
        </motion.div>
      ) : (
        /* List View */
        <motion.div
          className={styles.listViewContainer}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
        >
          <div className={styles.listHeaderRow}>
            <span>Project & ID</span>
            <span>Status</span>
            <span>Progress</span>
            <span>Tech Stack</span>
            <span>Updated</span>
            <span style={{ textAlign: "right" }}>Action</span>
          </div>

          {filteredProjects.map((project) => {
            const status = STATUS_MAP[project.status];
            return (
              <Link
                key={project.id}
                href={`/dashboard/projects/${project.id}`}
                className={styles.listItemLink}
              >
                <div className={styles.listItem}>
                  <div className={styles.listTitleCol}>
                    <span className={styles.listItemTitle}>{project.title}</span>
                    <span className={styles.listItemSub}>{project.subId}</span>
                  </div>

                  <div className={status.badgeClass}>
                    <span className={status.dotClass} />
                    <span className={styles.badgeText}>{status.label}</span>
                  </div>

                  <div className={styles.listProgressCol}>
                    <span className={styles.listProgressText}>{project.statusText}</span>
                    <div className={styles.track} style={{ height: 6 }}>
                      <div
                        className={`${styles.barFill} ${
                          project.status === "generating"
                            ? styles.barFillGenerating
                            : project.status === "completed"
                              ? styles.barFillCompleted
                              : styles.barFillDraft
                        }`}
                        style={{ width: `${project.progress}%` }}
                      />
                    </div>
                  </div>

                  <div className={styles.techRow}>
                    {project.techStack.map((tech) => (
                      <span key={tech} className={styles.techTag}>
                        {tech}
                      </span>
                    ))}
                  </div>

                  <span className={styles.listTime}>{timeAgo(project.updatedAt)}</span>

                  <div className={styles.listActionCol}>
                    <div className={styles.listOpenBtn}>
                      <span>Blueprint</span>
                      <ChevronRight size={14} />
                    </div>
                  </div>
                </div>
              </Link>
            );
          })}
        </motion.div>
      )}

      {/* Initialize Project Setup Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className={styles.modalOverlay}>
            <motion.div
              className={styles.modalContent}
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ duration: 0.2 }}
            >
              <div className={styles.modalHeader}>
                <div className={styles.modalTitleGroup}>
                  <div className={styles.modalIconBox}>
                    <Sparkles size={18} />
                  </div>
                  <div>
                    <h2 className={styles.modalHeading}>Initialize Architecture Project</h2>
                    <p className={styles.modalSub}>
                      Synthesize a complete software blueprint powered by PromptForge AI.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  className={styles.closeModalBtn}
                  onClick={() => setIsModalOpen(false)}
                >
                  <X size={18} />
                </button>
              </div>

              <form onSubmit={handleCreateProject} className={styles.modalForm}>
                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>Project Name</label>
                  <input
                    type="text"
                    placeholder="e.g., Hyperion Financial Auditing AI"
                    value={newTitle}
                    onChange={(e) => setNewTitle(e.target.value)}
                    required
                    className={styles.modalInput}
                  />
                </div>

                <div className={styles.fieldGroup}>
                  <label className={styles.fieldLabel}>Architecture Requirements / Idea Prompt</label>
                  <textarea
                    rows={3}
                    placeholder="Describe your vision, user flows, scale requirements, or target technology stack..."
                    value={newDescription}
                    onChange={(e) => setNewDescription(e.target.value)}
                    className={styles.modalTextarea}
                  />
                </div>

                <div className={styles.twoColRow}>
                  <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel}>AI Model Engine</label>
                    <select
                      value={newModel}
                      onChange={(e) => setNewModel(e.target.value)}
                      className={styles.modalSelect}
                    >
                      <option value="GPT-4o">GPT-4o (High Speed)</option>
                      <option value="Claude 3.5 Sonnet">Claude 3.5 Sonnet (Deep Reasoning)</option>
                      <option value="DeepSeek-R1">DeepSeek-R1 (Architect Master)</option>
                    </select>
                  </div>

                  <div className={styles.fieldGroup}>
                    <label className={styles.fieldLabel}>Scale Target</label>
                    <div className={styles.chipRow}>
                      {(["Starter", "Medium", "Enterprise"] as const).map((s) => (
                        <button
                          key={s}
                          type="button"
                          className={`${styles.scaleChip} ${newScale === s ? styles.scaleChipActive : ""}`}
                          onClick={() => setNewScale(s)}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className={styles.modalActions}>
                  <button
                    type="button"
                    className={styles.cancelBtn}
                    onClick={() => setIsModalOpen(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className={styles.submitBtn}>
                    <Sparkles size={15} />
                    <span>Synthesize Blueprint</span>
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
