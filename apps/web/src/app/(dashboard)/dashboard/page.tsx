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
  TrendingUp,
  Activity,
  MessageSquareText,
  Globe,
  X,
  Trash2,
  Zap,
  Server,
  ShoppingCart,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { useState, useMemo } from "react";

import { useProjects, type UserProject } from "@/context/ProjectsContext";

import styles from "./page.module.css";

// ── Types ────────────────────────────────────────────────────────────────────
type ProjectStatus = "draft" | "generating" | "completed" | "failed";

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

// ── Template Project Cards ──────────────────────────────────────────────────
const TEMPLATE_PROJECTS = [
  {
    id: "tmpl-saas",
    title: "SaaS Starter",
    description: "Full-stack SaaS boilerplate with auth, billing, and multi-tenancy — ready to deploy.",
    icon: Zap,
    iconColor: "#5b42f3",
    iconBg: "rgba(91,66,243,0.1)",
    accentColor: "#5b42f3",
    techStack: ["Next.js", "Stripe", "Postgres", "Redis"],
    category: "Full-Stack",
  },
  {
    id: "tmpl-api",
    title: "REST API",
    description: "Production-grade REST API scaffold with JWT auth, rate-limiting, and OpenAPI docs.",
    icon: Server,
    iconColor: "#0284c7",
    iconBg: "rgba(2,132,199,0.1)",
    accentColor: "#0284c7",
    techStack: ["Node.js", "Express", "MongoDB", "Docker"],
    category: "Backend",
  },
  {
    id: "tmpl-ecommerce",
    title: "E-Commerce",
    description: "Modern storefront with product catalog, cart, checkout, and inventory management.",
    icon: ShoppingCart,
    iconColor: "#059669",
    iconBg: "rgba(5,150,105,0.1)",
    accentColor: "#059669",
    techStack: ["React", "GraphQL", "Sanity", "Vercel"],
    category: "Commerce",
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

// ── SVG Activity Chart (driven by real project data) ─────────────────────────
function ActivityChart({ projects }: { projects: UserProject[] }) {
  const total = projects.length;
  const completed = projects.filter((p) => p.status === "completed").length;
  const active = projects.filter(
    (p) => p.status === "completed" || p.status === "generating"
  ).length;

  // Build last-7-days project creation data
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d.toDateString();
  });

  const dailyCounts = days.map((day) =>
    projects.filter((p) => new Date(p.createdAt).toDateString() === day).length
  );

  const maxCount = Math.max(...dailyCounts, 1);

  // Map to SVG coordinates (0-400 wide, 0-60 tall, flipped Y)
  const toY = (count: number) => 55 - (count / maxCount) * 45;
  const toX = (i: number) => (i / 6) * 400;

  const primaryPath = dailyCounts
    .map((c, i) => `${i === 0 ? "M" : "L"} ${toX(i)},${toY(c)}`)
    .join(" ");

  const areaPath = `${primaryPath} L ${toX(6)},60 L ${toX(0)},60 Z`;

  const completedCounts = days.map(
    (day) =>
      projects.filter(
        (p) => p.status === "completed" && new Date(p.updatedAt).toDateString() === day
      ).length
  );
  const completedPath = completedCounts
    .map((c, i) => `${i === 0 ? "M" : "L"} ${toX(i)},${toY(c)}`)
    .join(" ");

  return (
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
          <span>{total > 0 ? `${total} total project${total !== 1 ? "s" : ""}` : "No projects yet"}</span>
        </div>
      </div>

      <div className={styles.chartMetrics}>
        <div className={styles.chartMetricItem}>
          <span className={styles.chartMetricVal}>{active}</span>
          <span className={styles.chartMetricLabel}>
            <span className={styles.chartDotPurple} /> Active Workspaces
          </span>
        </div>
        <div className={styles.chartMetricItem}>
          <span className={styles.chartMetricVal}>{completed}</span>
          <span className={styles.chartMetricLabel}>
            <span className={styles.chartDotEmerald} /> Completed Blueprints
          </span>
        </div>
      </div>

      {/* SVG Dynamic Chart */}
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

          {total === 0 ? (
            /* Empty state — flat baseline */
            <>
              <path
                d="M 0,58 L 400,58 L 400,60 L 0,60 Z"
                fill="url(#purpleAreaGrad)"
              />
              <path
                d="M 0,58 L 400,58"
                fill="none"
                stroke="url(#purpleStrokeGrad)"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray="6 4"
              />
            </>
          ) : (
            <>
              <path d={areaPath} fill="url(#purpleAreaGrad)" />
              <path
                d={completedPath}
                fill="none"
                stroke="#059669"
                strokeWidth="2"
                strokeDasharray="6 3"
                className={styles.movingDashEmerald}
              />
              <path
                d={primaryPath}
                fill="none"
                stroke="url(#purpleStrokeGrad)"
                strokeWidth="2.5"
                strokeLinecap="round"
                className={styles.movingPathPurple}
              />
              {dailyCounts.map((c, i) =>
                c > 0 ? (
                  <circle
                    key={i}
                    cx={toX(i)}
                    cy={toY(c)}
                    r="3.5"
                    fill="#5b42f3"
                    stroke="#ffffff"
                    strokeWidth="1.5"
                  />
                ) : null
              )}
            </>
          )}
        </svg>
        {total === 0 && (
          <p style={{ fontSize: "11px", color: "#8e8e93", textAlign: "center", marginTop: "6px" }}>
            Create your first project to see activity
          </p>
        )}
      </div>
    </motion.div>
  );
}

// ── Component ───────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const router = useRouter();
  const { projects, isLoaded, deleteProject, activeCount, completedCount } = useProjects();
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [promptIdx, setPromptIdx] = useState<number>(0);
  const [activeDomain, setActiveDomain] = useState<string>("DevTools");
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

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

  const totalGenerations = projects.reduce((acc, p) => acc + p.generationCount, 0);

  return (
    <div className={styles.dashboardContainer}>

      {/* KPI Stats Bar */}
      <motion.div
        className={styles.kpiGrid}
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Dynamic Line Chart Widget */}
        <ActivityChart projects={projects} />

        {/* Card: Quick Prompt Launcher Widget */}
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

          <Link href="/dashboard/projects/new" className={styles.launchPromptBtnTop}>
            <Sparkles size={13} />
            <span>Launch with AI</span>
          </Link>
        </motion.div>

        {/* Card: Domain Focus Widget */}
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
            <span>Filter domain</span>
          </button>
        </motion.div>
      </motion.div>

      {/* Stats Summary Row */}
      {isLoaded && projects.length > 0 && (
        <motion.div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, 1fr)",
            gap: "12px",
            marginBottom: "4px",
          }}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          {[
            { label: "Total Projects", value: projects.length, color: "#5b42f3" },
            { label: "Active Workspaces", value: activeCount, color: "#059669" },
            { label: "Blueprints Generated", value: totalGenerations, color: "#0284c7" },
          ].map((stat) => (
            <div
              key={stat.label}
              style={{
                background: "rgba(255,255,255,0.65)",
                backdropFilter: "blur(20px)",
                border: "1px solid rgba(255,255,255,0.7)",
                borderRadius: "14px",
                padding: "14px 18px",
                display: "flex",
                alignItems: "center",
                gap: "12px",
                boxShadow: "0 2px 12px rgba(91,66,243,0.06)",
              }}
            >
              <span
                style={{
                  fontSize: "24px",
                  fontWeight: "800",
                  color: stat.color,
                  lineHeight: 1,
                }}
              >
                {stat.value}
              </span>
              <span style={{ fontSize: "12px", color: "#6e6e73", fontWeight: "500" }}>
                {stat.label}
              </span>
            </div>
          ))}
        </motion.div>
      )}

      {/* Section Header */}
      <div className={styles.sectionHeader}>
        <div>
          <div className={styles.titleBadge}>
            <Sparkles size={13} className={styles.sparkleIcon} />
            <span>AI Architecture Engine</span>
          </div>
          <h1 className={styles.mainTitle}>Active Workspaces</h1>
          <p className={styles.mainSubtitle}>
            {projects.length === 0
              ? "You have no projects yet. Initialize your first AI architecture project below."
              : "Manage and monitor your AI architecture projects. Click on a project to view detailed blueprints."}
          </p>
        </div>

        {/* View Layout Switcher */}
        {projects.length > 0 && (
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
        )}
      </div>

      {/* Search & Filter Controls — only shown when user has projects */}
      {projects.length > 0 && (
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
      )}

      {/* Delete Confirm Overlay */}
      <AnimatePresence>
        {confirmDeleteId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: "fixed",
              inset: 0,
              background: "rgba(10,10,10,0.4)",
              backdropFilter: "blur(4px)",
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
                background: "#fff",
                borderRadius: "20px",
                padding: "28px 32px",
                maxWidth: "380px",
                width: "90%",
                boxShadow: "0 20px 60px rgba(10,10,10,0.2)",
                textAlign: "center",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <Trash2 size={28} color="#dc2626" style={{ marginBottom: "12px" }} />
              <h3 style={{ fontSize: "17px", fontWeight: "800", color: "#0a0a0a", marginBottom: "8px" }}>
                Delete Project?
              </h3>
              <p style={{ fontSize: "13px", color: "#6e6e73", marginBottom: "22px" }}>
                This will permanently delete the project and all its blueprints. This action cannot be undone.
              </p>
              <div style={{ display: "flex", gap: "10px", justifyContent: "center" }}>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteId(null)}
                  style={{
                    padding: "9px 20px",
                    borderRadius: "10px",
                    border: "1px solid rgba(10,10,10,0.15)",
                    background: "transparent",
                    fontSize: "13px",
                    fontWeight: "600",
                    cursor: "pointer",
                    color: "#0a0a0a",
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={() => {
                    deleteProject(confirmDeleteId);
                    setConfirmDeleteId(null);
                  }}
                  style={{
                    padding: "9px 20px",
                    borderRadius: "10px",
                    border: "none",
                    background: "#dc2626",
                    fontSize: "13px",
                    fontWeight: "700",
                    cursor: "pointer",
                    color: "#fff",
                  }}
                >
                  Delete
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Projects Display: GRID or LIST */}
      {viewMode === "grid" ? (
        <motion.div
          className={styles.projectsGrid}
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          {/* Action Card: + Initialize Project — always first */}
          <motion.div variants={itemVariants}>
            <Link href="/dashboard/projects/new" className={styles.cardLink}>
              <div className={styles.initCard}>
                <div className={styles.initIconCircle}>
                  <Plus size={24} />
                </div>
                <h3 className={styles.initTitle}>Initialize Project</h3>
                <p className={styles.initSub}>Open AI Idea Analysis</p>
              </div>
            </Link>
          </motion.div>

          {/* Template Project Cards */}
          {TEMPLATE_PROJECTS.map((tmpl) => {
            const Icon = tmpl.icon;
            return (
              <motion.div key={tmpl.id} variants={itemVariants}>
                <div
                  className={styles.templateCard}
                  style={{ "--tmpl-accent": tmpl.accentColor } as React.CSSProperties}
                >
                  {/* Template Category Badge */}
                  <span className={styles.templateBadge} style={{ color: tmpl.accentColor, background: tmpl.iconBg, borderColor: `${tmpl.accentColor}33` }}>
                    {tmpl.category}
                  </span>

                  {/* Icon + Title */}
                  <div className={styles.templateHeaderRow}>
                    <div className={styles.templateIconCircle} style={{ background: tmpl.iconBg, border: `1px solid ${tmpl.accentColor}33`, color: tmpl.iconColor }}>
                      <Icon size={20} />
                    </div>
                    <h3 className={styles.templateTitle}>{tmpl.title}</h3>
                  </div>

                  <p className={styles.templateDesc}>{tmpl.description}</p>

                  {/* Tech Stack Tags */}
                  <div className={styles.templateTechRow}>
                    {tmpl.techStack.map((tech) => (
                      <span key={tech} className={styles.templateTechTag}>{tech}</span>
                    ))}
                  </div>

                  {/* Use Template Button */}
                  <Link
                    href={`/dashboard/projects/new?template=${encodeURIComponent(tmpl.title)}`}
                    className={styles.useTemplateBtn}
                    style={{ background: tmpl.accentColor }}
                  >
                    <Sparkles size={13} />
                    <span>Use Template</span>
                  </Link>
                </div>
              </motion.div>
            );
          })}

          {filteredProjects.map((project) => {
            const status = STATUS_MAP[project.status];
            return (
              <motion.div key={project.id} variants={itemVariants} style={{ position: "relative" }}>
                {/* Delete Button */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    e.stopPropagation();
                    setConfirmDeleteId(project.id);
                  }}
                  title="Delete project"
                  style={{
                    position: "absolute",
                    top: "12px",
                    right: "12px",
                    zIndex: 10,
                    width: "26px",
                    height: "26px",
                    borderRadius: "9999px",
                    background: "rgba(220,38,38,0.1)",
                    border: "1px solid rgba(220,38,38,0.2)",
                    color: "#dc2626",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    opacity: 0,
                    transition: "opacity 0.2s",
                  }}
                  className={styles.deleteBtn}
                >
                  <Trash2 size={11} />
                </button>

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

          {/* Empty state: no matching filter results (but has projects) */}
          {projects.length > 0 && filteredProjects.length === 0 && (
            <motion.div variants={itemVariants} style={{ gridColumn: "1 / -1", textAlign: "center", padding: "40px 0" }}>
              <Search size={32} style={{ color: "#c4c4c4", marginBottom: "8px" }} />
              <p style={{ fontSize: "14px", color: "#6e6e73" }}>No projects match your search.</p>
              <button
                type="button"
                onClick={() => { setSearchQuery(""); setStatusFilter("all"); }}
                style={{
                  marginTop: "10px",
                  fontSize: "13px",
                  color: "#5b42f3",
                  background: "none",
                  border: "none",
                  cursor: "pointer",
                  fontWeight: "600",
                }}
              >
                Clear filters
              </button>
            </motion.div>
          )}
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

          {filteredProjects.length === 0 && (
            <div style={{ textAlign: "center", padding: "40px 0" }}>
              <p style={{ fontSize: "14px", color: "#6e6e73" }}>
                {projects.length === 0
                  ? "No projects yet. Create your first one!"
                  : "No projects match your filters."}
              </p>
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
