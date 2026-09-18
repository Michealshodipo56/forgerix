"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  Sparkles,
  Plus,
  Play,
  ArrowRight,
  Bot,
  FileText,
  Zap,
  Globe,
  Smartphone,
  Server,
  Cpu,
  Folder,
  CheckCircle2,
  Loader2,
  XCircle,
  Clock,
  Search,
  Trash2,
  SlidersHorizontal,
  ChevronRight,
  ArrowUpRight,
  Database,
  Code2,
  LayoutGrid,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useState, useMemo } from "react";

import { useToast } from "@/components/feedback/Toast";
import { useGeneration } from "@/context/GenerationContext";
import { useProjects } from "@/context/ProjectsContext";
import type { Project } from "@/lib/projects";

import styles from "./page.module.css";

function getTechTags(project: Project): string[] {
  const stack = (project.techPreferences?.stackSummary ?? {}) as Record<string, unknown>;
  return Object.values(stack).filter((v): v is string => typeof v === "string" && v.length > 0);
}

function getDisplayProgress(project: Project, liveProgress?: number): number {
  if (project.status === "completed") return 100;
  if (project.status === "generating") {
    const value = liveProgress ?? project.progress ?? 0;
    return Math.max(value, 4);
  }
  return 0;
}

function projectCardHref(project: Project, generating: boolean): string {
  if (generating || project.status === "failed") return `/dashboard/projects/new?project=${project.id}`;
  return `/dashboard/projects/${project.id}`;
}

// ── Status Config ────────────────────────────────────────────────────────────
type ProjectStatus = "draft" | "generating" | "completed" | "failed";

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
    icon: <Loader2 size={11} style={{ animation: "spin 2s linear infinite" }} />,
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

// ── Rich 3D Diagram Illustration (Logo Mark + Soft Ground Glow) ─────────────
function HeroRichDiagram() {
  const cards = [
    {
      id: "prd",
      title: "PRD",
      sub: "Document",
      icon: FileText,
      color: "#5b42f3",
      bg: "rgba(91,66,243,0.12)",
      className: styles.cardPrd,
      floatY: [0, -6, 0],
      duration: 3.8,
      delay: 0.1,
    },
    {
      id: "db",
      title: "Database",
      sub: "Schema",
      icon: Database,
      color: "#0284c7",
      bg: "rgba(2,132,199,0.12)",
      className: styles.cardDb,
      floatY: [0, -7, 0],
      duration: 4.2,
      delay: 0.3,
    },
    {
      id: "backend",
      title: "Backend",
      sub: "Blueprint",
      icon: Server,
      color: "#4f46e5",
      bg: "rgba(79,70,229,0.12)",
      className: styles.cardBackend,
      floatY: [0, -6, 0],
      duration: 3.5,
      delay: 0.5,
    },
    {
      id: "arch",
      title: "Architecture",
      sub: "Design",
      icon: Cpu,
      color: "#7c3aed",
      bg: "rgba(124,58,237,0.12)",
      className: styles.cardArch,
      floatY: [0, -7, 0],
      duration: 4.0,
      delay: 0.2,
    },
    {
      id: "api",
      title: "API",
      sub: "Specification",
      icon: Code2,
      color: "#059669",
      bg: "rgba(5,150,105,0.12)",
      className: styles.cardApi,
      floatY: [0, -6, 0],
      duration: 3.6,
      delay: 0.4,
    },
    {
      id: "frontend",
      title: "Frontend",
      sub: "Blueprint",
      icon: LayoutGrid,
      color: "#d97706",
      bg: "rgba(217,119,6,0.12)",
      className: styles.cardFrontend,
      floatY: [0, -7, 0],
      duration: 4.4,
      delay: 0.6,
    },
  ];

  return (
    <div className={styles.diagramWrapper}>
      <svg
        viewBox="0 0 520 320"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={styles.diagramSvgBackground}
      >
        <defs>
          <radialGradient id="groundGlowRadial" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#7c3aed" stopOpacity="0.45" />
            <stop offset="40%" stopColor="#5b42f3" stopOpacity="0.2" />
            <stop offset="100%" stopColor="#5b42f3" stopOpacity="0" />
          </radialGradient>

          <radialGradient id="centerLogoHalo" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#a855f7" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#5b42f3" stopOpacity="0" />
          </radialGradient>
        </defs>

        <ellipse
          cx="260"
          cy="235"
          rx="125"
          ry="24"
          fill="url(#groundGlowRadial)"
          filter="blur(14px)"
        />
        <ellipse
          cx="260"
          cy="235"
          rx="70"
          ry="12"
          fill="#5b42f3"
          fillOpacity="0.2"
          filter="blur(8px)"
        />

        <circle cx="260" cy="140" r="75" fill="url(#centerLogoHalo)" />

        <path
          d="M 125 35 L 260 140"
          stroke="#7c3aed"
          strokeWidth="1.5"
          strokeDasharray="4 4"
          opacity="0.4"
        />
        <path
          d="M 120 140 L 260 140"
          stroke="#0284c7"
          strokeWidth="1.5"
          strokeDasharray="4 4"
          opacity="0.4"
        />
        <path
          d="M 135 245 L 260 140"
          stroke="#4f46e5"
          strokeWidth="1.5"
          strokeDasharray="4 4"
          opacity="0.4"
        />
        <path
          d="M 395 45 L 260 140"
          stroke="#7c3aed"
          strokeWidth="1.5"
          strokeDasharray="4 4"
          opacity="0.4"
        />
        <path
          d="M 400 140 L 260 140"
          stroke="#059669"
          strokeWidth="1.5"
          strokeDasharray="4 4"
          opacity="0.4"
        />
        <path
          d="M 385 245 L 260 140"
          stroke="#d97706"
          strokeWidth="1.5"
          strokeDasharray="4 4"
          opacity="0.4"
        />

        <g fill="#7c3aed" opacity="0.65">
          <path d="M 160 20 L 162 25 L 167 27 L 162 29 L 160 34 L 158 29 L 153 27 L 158 25 Z" />
          <path d="M 360 260 L 361 264 L 365 265 L 361 266 L 360 270 L 359 266 L 355 265 L 359 264 Z" />
          <path d="M 430 80 L 431 83 L 434 84 L 431 85 L 430 88 L 429 85 L 426 84 L 429 83 Z" />
        </g>
      </svg>

      <div className={styles.centerLogoWrapper}>
        <motion.div
          className={styles.centerLogoContainer}
          animate={{ y: [0, -6, 0] }}
          transition={{
            duration: 3.8,
            repeat: Infinity,
            repeatType: "reverse",
            ease: "easeInOut",
          }}
        >
          <img
            src="/logo.webp"
            alt="PromptForge Logo"
            className={styles.centerLogoMark}
          />
        </motion.div>
      </div>

      {cards.map((card, i) => {
        const Icon = card.icon;
        return (
          <motion.div
            key={card.id}
            initial={{ opacity: 0, scale: 0.8, y: 0 }}
            animate={{
              opacity: 1,
              scale: 1,
              y: card.floatY,
            }}
            transition={{
              opacity: { duration: 0.4, delay: 0.1 + i * 0.08 },
              scale: { duration: 0.4, delay: 0.1 + i * 0.08 },
              y: {
                duration: card.duration,
                repeat: Infinity,
                repeatType: "reverse",
                ease: "easeInOut",
                delay: card.delay,
              },
            }}
            className={`${styles.diagramCard} ${card.className}`}
          >
            <div
              className={styles.cardIconBadge}
              style={{ background: card.bg, color: card.color }}
            >
              <Icon size={14} />
            </div>
            <div className={styles.cardLabelBox}>
              <span className={styles.cardTitleText}>{card.title}</span>
              <span className={styles.cardSubText}>{card.sub}</span>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}

// ── Main Dashboard Page Component ──────────────────────────────────────────
export default function DashboardPage() {
  const router = useRouter();
  const { projects, deleteProject } = useProjects();
  const { getSession } = useGeneration();
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Template cards definition
  const TEMPLATE_CARDS = [
    {
      id: "tmpl-saas",
      title: "SaaS Starter",
      desc: "Launch your SaaS product with a complete blueprint.",
      icon: Zap,
      iconColor: "#5b42f3",
      iconBg: "rgba(91,66,243,0.12)",
      popular: true,
    },
    {
      id: "tmpl-webapp",
      title: "Web Application",
      desc: "Plan and build modern web applications.",
      icon: Globe,
      iconColor: "#059669",
      iconBg: "rgba(5,150,105,0.12)",
      popular: false,
    },
    {
      id: "tmpl-mobile",
      title: "Mobile App",
      desc: "Create cross-platform mobile app blueprint.",
      icon: Smartphone,
      iconColor: "#0284c7",
      iconBg: "rgba(2,132,199,0.12)",
      popular: false,
    },
    {
      id: "tmpl-api",
      title: "API Service",
      desc: "Design and document robust API services.",
      icon: Server,
      iconColor: "#ea580c",
      iconBg: "rgba(234,88,12,0.12)",
      popular: false,
    },
    {
      id: "tmpl-aitool",
      title: "AI Tool / Platform",
      desc: "Build AI powered tools and platforms.",
      icon: Cpu,
      iconColor: "#7c3aed",
      iconBg: "rgba(124,58,237,0.12)",
      popular: false,
    },
  ];

  // Quick Action cards definition
  const QUICK_ACTIONS = [
    {
      title: "QUICK PROMPT",
      desc: "Describe your idea in plain English and let AI handle the rest.",
      icon: Sparkles,
      href: "/dashboard/prompts",
    },
    {
      title: "REFINE A PROMPT",
      desc: "Paste an existing brief or prompt and structure it with AI.",
      icon: FileText,
      href: "/dashboard/prompts",
    },
    {
      title: "AI AGENT HUB",
      desc: "Configure agents, models, and behaviours for your projects.",
      icon: Bot,
      href: "/dashboard/agents",
    },
    {
      title: "DOMAINS",
      desc: "Pick a domain and generate a tailored project blueprint.",
      icon: Globe,
      href: "/dashboard/domains",
    },
  ];

  // Filtered projects logic
  const filteredProjects = useMemo(() => {
    return projects.filter((p) => {
      const matchesSearch =
        (p.title || p.name).toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        getTechTags(p).some((t) => t.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesStatus =
        statusFilter === "all" ||
        (statusFilter === "active" && (p.status === "completed" || p.status === "generating")) ||
        p.status === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [projects, searchQuery, statusFilter]);

  const totalDocuments = projects.reduce((acc, p) => acc + (p.documentsCount || 0), 0);

  return (
    <div className={styles.dashboardContainer}>

      {/* ── 1. Hero Banner Section ── */}
      <motion.div
        className={styles.heroBanner}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
      >
        <div className={styles.heroContent}>
          <div className={styles.engineBadge}>
            <Sparkles size={13} />
            <span>AI ARCHITECT ENGINE</span>
          </div>

          <h1 className={styles.heroHeadline}>
            Turn ideas into complete software <span className={styles.highlightText}>blueprints</span>
          </h1>

          <p className={styles.heroSubtitle}>
            Describe your project idea and our AI agents will generate everything you need to build it.
          </p>

          <div className={styles.heroActions}>
            <Link href="/dashboard/projects/new" className={styles.heroPrimaryBtn}>
              <Sparkles size={15} />
              <span>
                {projects.length > 0 ? "Create New Project" : "Create Your First Project"}
              </span>
            </Link>

            <button
              type="button"
              className={styles.heroSecondaryBtn}
              onClick={() =>
                toast({
                  title: "Overview video coming soon",
                  description:
                    "Learn how AI agents construct your architecture blueprints in seconds.",
                })
              }
            >
              <Play size={13} fill="currentColor" />
              <span>Watch how it works</span>
            </button>
          </div>

          {/* Feature Tags (Two Explicit Rows to Match Target Design) */}
          <div className={styles.heroTagsContainer}>
            <div className={styles.heroTagsRow}>
              <span className={styles.heroTagItem}>
                <Sparkles size={13} className={styles.heroTagIcon} />
                <span>13 AI Agents</span>
              </span>
              <span className={styles.heroTagItem}>
                <Plus size={13} className={styles.heroTagIcon} />
                <span>End-to-end Planning</span>
              </span>
              <span className={styles.heroTagItem}>
                <ArrowRight size={13} className={styles.heroTagIcon} />
                <span>Export in Multiple Formats</span>
              </span>
            </div>
            <div className={styles.heroTagsRow}>
              <span className={styles.heroTagItem}>
                <Play size={13} className={styles.heroTagIcon} />
                <span>Developer Ready</span>
              </span>
            </div>
          </div>
        </div>

        {/* Right 3D Diagram Illustration (Official Logo Mark + Animated Floating Cards) */}
        <HeroRichDiagram />
      </motion.div>

      {/* ── 2. Quick Action Cards (4 Column Grid) ── */}
      <motion.div
        className={styles.quickGrid}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, delay: 0.1 }}
      >
        {QUICK_ACTIONS.map((action) => {
          const Icon = action.icon;
          return (
            <Link key={action.title} href={action.href} className={styles.quickCard}>
              <div className={styles.quickLeft}>
                <div className={styles.quickIconBox}>
                  <Icon size={20} />
                </div>
                <div className={styles.quickInfo}>
                  <span className={styles.quickTitle}>{action.title}</span>
                  <span className={styles.quickSub}>{action.desc}</span>
                </div>
              </div>
              <div className={styles.quickArrowBtn}>
                <ChevronRight size={15} />
              </div>
            </Link>
          );
        })}
      </motion.div>

      {/* ── Active Workspaces (User Projects List) ── */}
      {projects.length > 0 && (
        <div className={styles.workspacesSection}>
          <div className={styles.sectionHeaderRow}>
            <div>
              <h2 className={styles.sectionTitle}>Active Workspaces</h2>
              <p className={styles.sectionSubtitle}>
                Manage and monitor your AI architecture projects
              </p>
            </div>
          </div>

          {/* Filter Bar */}
          <div className={styles.controlsBar}>
            <div className={styles.searchWrapper}>
              <Search size={15} className={styles.searchIcon} />
              <input
                type="text"
                placeholder="Filter projects by title or stack..."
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
                  ×
                </button>
              )}
            </div>

            <div className={styles.filterPills}>
              <SlidersHorizontal size={14} style={{ color: "#8e8e93", marginRight: 4 }} />
              {[
                { id: "all", label: "All Projects" },
                { id: "active", label: "Active" },
                { id: "generating", label: "Generating" },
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

          {/* Projects Grid */}
          <div className={styles.projectsGrid}>
            {filteredProjects.map((project) => {
              const session = getSession(project.id);
              const generating =
                project.status === "generating" ||
                session?.status === "running" ||
                session?.status === "queued";
              const status = STATUS_MAP[generating ? "generating" : project.status];
              const progress = getDisplayProgress(
                generating ? { ...project, status: "generating" } : project,
                session?.progress,
              );
              return (
                <div key={project.id} style={{ position: "relative" }}>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      setConfirmDeleteId(project.id);
                    }}
                    title="Delete project"
                    style={{
                      position: "absolute",
                      top: 14,
                      right: 14,
                      zIndex: 10,
                      width: 26,
                      height: 26,
                      borderRadius: 9999,
                      background: "rgba(220,38,38,0.1)",
                      border: "1px solid rgba(220,38,38,0.2)",
                      color: "#dc2626",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                    }}
                  >
                    <Trash2 size={11} />
                  </button>

                  <Link href={projectCardHref(project, generating)} className={styles.cardLink}>
                    <div className={styles.projectCard}>
                      <div className={styles.cardHeaderRow}>
                        <div className={styles.cardTitleBox}>
                          <div className={styles.projectIconBadge}>
                            <Bot size={18} />
                          </div>
                          <div>
                            <h3 className={styles.cardTitle}>{project.title || project.name}</h3>
                            <span className={styles.cardSubId}>ID: {project.id.slice(0, 8).toUpperCase()}</span>
                          </div>
                        </div>

                        <div className={status.badgeClass}>
                          <span className={status.dotClass} />
                          <span>{status.label}</span>
                        </div>
                      </div>

                      <p className={styles.cardDesc}>{project.description}</p>

                      <div
                        className={`${styles.progressContainer} ${
                          generating ? "page_progressContainer__W6eRf" : ""
                        }`}
                      >
                        <div className={styles.progressLabelRow}>
                          <span>Status: <strong>{status.label}</strong></span>
                          <span>{Math.round(progress)}%</span>
                        </div>
                        <div className={styles.track}>
                          <div
                            className={`${styles.barFill} ${
                              generating
                                ? styles.barFillGenerating
                                : project.status === "completed"
                                  ? styles.barFillCompleted
                                  : styles.barFillDraft
                            }`}
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                      </div>

                      <div className={styles.techRow}>
                        {getTechTags(project).map((tech) => (
                          <span key={tech} className={styles.techTag}>
                            {tech}
                          </span>
                        ))}
                      </div>

                      <div className={styles.cardFooter}>
                        <span className={styles.footerItem}>
                          <Clock size={12} />
                          {timeAgo(project.updatedAt)}
                        </span>
                        <div className={styles.openBtnHint}>
                          <span>Open</span>
                          <ArrowUpRight size={13} />
                        </div>
                      </div>
                    </div>
                  </Link>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ── 3. Main Grid (Get Started + How PromptForge Works) ── */}
      <div className={styles.mainGrid}>

        {/* Left Column */}
        <div className={styles.leftSection}>

          {/* Templates Section */}
          <motion.div
            className={styles.templatesSection}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.15 }}
          >
            <div className={styles.sectionHeaderRow}>
              <div>
                <h2 className={styles.sectionTitle}>Get Started in Minutes</h2>
                <p className={styles.sectionSubtitle}>Choose a template or start from scratch</p>
              </div>

              <Link href="/templates" className={styles.browseAllLink}>
                <span>Browse all templates</span>
                <ArrowRight size={14} />
              </Link>
            </div>

            {/* 5 Template Cards Grid */}
            <div className={styles.templatesGrid}>
              {TEMPLATE_CARDS.map((tmpl) => {
                const Icon = tmpl.icon;
                return (
                  <Link
                    key={tmpl.id}
                    href={`/dashboard/projects/new?template=${encodeURIComponent(tmpl.title)}`}
                    className={styles.templateCard}
                  >
                    {tmpl.popular && <span className={styles.popularBadge}>Popular</span>}

                    <div
                      className={styles.templateIconCircle}
                      style={{ background: tmpl.iconBg, color: tmpl.iconColor }}
                    >
                      <Icon size={18} />
                    </div>

                    <h3 className={styles.templateName}>{tmpl.title}</h3>
                    <p className={styles.templateDesc}>{tmpl.desc}</p>

                    <div className={styles.templateFooter}>
                      <ChevronRight size={14} className={styles.templateArrow} />
                    </div>
                  </Link>
                );
              })}
            </div>

            {/* Stats Counter Row */}
            <div className={styles.statsRow}>
              {[
                { label: "Projects Created", val: projects.length, icon: Folder, color: "#5b42f3", bg: "rgba(91,66,243,0.1)" },
                { label: "Documents Generated", val: totalDocuments, icon: FileText, color: "#059669", bg: "rgba(5,150,105,0.1)" },
                { label: "AI Agents Ready", val: 13, icon: Bot, color: "#ea580c", bg: "rgba(234,88,12,0.1)" },
                { label: "Possibilities", val: "∞", icon: Sparkles, color: "#7c3aed", bg: "rgba(124,58,237,0.1)" },
              ].map((st) => {
                const Icon = st.icon;
                return (
                  <div key={st.label} className={styles.statCard}>
                    <div className={styles.statIconBox} style={{ background: st.bg, color: st.color }}>
                      <Icon size={18} />
                    </div>
                    <div>
                      <div className={styles.statVal}>{st.val}</div>
                      <div className={styles.statLabel}>{st.label}</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </motion.div>

        </div>

        {/* Right Column: "How PromptForge Works" Card with Attached Glass Rings Image Background */}
        <motion.div
          className={styles.worksCard}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, delay: 0.2 }}
        >
          {/* Glass Rings Background Image */}
          <div className={styles.worksBgOverlay}>
            <img
              src="/images/how-it-works-rings.jpg"
              alt=""
              className={styles.worksBgImage}
            />
          </div>

          <h2 className={styles.worksTitle}>How PromptForge Works</h2>

          <div className={styles.stepperContainer}>
            <div className={styles.stepperLine} />

            {[
              {
                num: "1",
                title: "Describe Your Idea",
                sub: "Tell us what you want to build.",
              },
              {
                num: "2",
                title: "AI Agents Work",
                sub: "Our agents collaborate and generate all project assets.",
              },
              {
                num: "3",
                title: "Review & Refine",
                sub: "Inspect, refine and customize the outputs.",
              },
              {
                num: "4",
                title: "Export & Build",
                sub: "Download everything and start building with confidence.",
              },
            ].map((st) => (
              <div key={st.num} className={styles.stepItem}>
                <div className={styles.stepNumCircle}>{st.num}</div>
                <div className={styles.stepContent}>
                  <span className={styles.stepHeaderTitle}>{st.title}</span>
                  <span className={styles.stepSubText}>{st.sub}</span>
                </div>
              </div>
            ))}
          </div>
        </motion.div>
      </div>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {confirmDeleteId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(10,10,10,0.5)",
              backdropFilter: "blur(6px)",
              zIndex: 200,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
            onClick={() => setConfirmDeleteId(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              style={{
                background: "#ffffff",
                borderRadius: "20px",
                padding: "28px 32px",
                maxWidth: "380px",
                width: "90%",
                boxShadow: "0 20px 60px rgba(10,10,10,0.25)",
                textAlign: "center",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <Trash2 size={28} color="#dc2626" style={{ marginBottom: "12px" }} />
              <h3 style={{ fontSize: "17px", fontWeight: "800", color: "#0a0a0a", marginBottom: "8px" }}>
                Delete Workspace?
              </h3>
              <p style={{ fontSize: "13px", color: "#64748b", marginBottom: "22px" }}>
                This will permanently remove the workspace and all generated architecture blueprints.
              </p>
              <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(null)}
                  style={{
                    padding: "9px 20px",
                    borderRadius: "10px",
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    fontSize: "13px",
                    fontWeight: "600",
                    cursor: "pointer",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    const id = confirmDeleteId;
                    setConfirmDeleteId(null);
                    if (!id) return;
                    void deleteProject(id)
                      .then(() => {
                        toast({
                          title: "Project deleted successfully",
                          variant: "success",
                        });
                      })
                      .catch((err: Error) => {
                        toast({
                          title: "Failed to delete project",
                          description: err.message || "An unexpected error occurred.",
                          variant: "error",
                        });
                      });
                  }}
                  style={{
                    padding: "9px 20px",
                    borderRadius: "10px",
                    border: "none",
                    background: "#dc2626",
                    color: "#ffffff",
                    fontSize: "13px",
                    fontWeight: "700",
                    cursor: "pointer",
                  }}
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
