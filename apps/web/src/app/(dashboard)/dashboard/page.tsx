"use client";

import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import {
  Sparkles,
  Plus,
  ArrowRight,
  Bot,
  Zap,
  Globe,
  Smartphone,
  Server,
  Cpu,
  Folder,
  Clock,
  Search,
  Trash2,
  ChevronRight,
  LayoutGrid,
  List,
  ArrowDownWideNarrow,
  ArrowUpRight,
} from "lucide-react";
import Link from "next/link";
import React, { useState, useMemo } from "react";

import { useToast } from "@/components/feedback/Toast";
import { useGeneration } from "@/context/GenerationContext";
import { useProjects } from "@/context/ProjectsContext";
import type { Project } from "@/lib/projects";

import styles from "./page.module.css";

function getTechTags(project: Project): string[] {
  const stack = (project.techPreferences?.stackSummary ?? {}) as Record<
    string,
    unknown
  >;
  return Object.values(stack).filter(
    (v): v is string => typeof v === "string" && v.length > 0,
  );
}

function getDisplayProgress(project: Project, liveProgress?: number): number {
  if (project.status === "completed") return 100;
  if (project.status === "generating") {
    const value = liveProgress ?? project.progress ?? 0;
    return Math.min(100, Math.max(0, value));
  }
  return 0;
}

function projectCardHref(project: Project, generating: boolean): string {
  if (generating || project.status === "failed")
    return `/dashboard/projects/new?project=${project.id}`;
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
  }
> = {
  draft: {
    label: "Draft",
    dotClass: styles.dotDraft,
    badgeClass: styles.badgeDraft,
  },
  generating: {
    label: "Generating",
    dotClass: styles.dotGenerating,
    badgeClass: styles.badgeGenerating,
  },
  completed: {
    label: "Active",
    dotClass: styles.dotCompleted,
    badgeClass: styles.badgeCompleted,
  },
  failed: {
    label: "Error",
    dotClass: styles.dotFailed,
    badgeClass: styles.badgeFailed,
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

export default function DashboardPage() {
  const { projects, deleteProject, isLoaded } = useProjects();
  const { getSession } = useGeneration();
  const { toast } = useToast();
  const reduceMotion = useReducedMotion();
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState<string>("");
  const [view, setView] = useState<"list" | "grid">("list");
  const [sort, setSort] = useState<"recent" | "name">("recent");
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
    },
    {
      id: "tmpl-webapp",
      title: "Web Application",
      desc: "Plan and build modern web applications.",
      icon: Globe,
      iconColor: "#059669",
      iconBg: "rgba(5,150,105,0.12)",
    },
    {
      id: "tmpl-mobile",
      title: "Mobile App",
      desc: "Create cross-platform mobile app blueprint.",
      icon: Smartphone,
      iconColor: "#0284c7",
      iconBg: "rgba(2,132,199,0.12)",
    },
    {
      id: "tmpl-api",
      title: "API Service",
      desc: "Design and document robust API services.",
      icon: Server,
      iconColor: "#ea580c",
      iconBg: "rgba(234,88,12,0.12)",
    },
    {
      id: "tmpl-aitool",
      title: "AI Tool / Platform",
      desc: "Build AI powered tools and platforms.",
      icon: Cpu,
      iconColor: "#7c3aed",
      iconBg: "rgba(124,58,237,0.12)",
    },
  ];

  const tools = [
    { title: "Prompt Studio", icon: Sparkles, href: "/dashboard/prompts" },
    { title: "Agent settings", icon: Bot, href: "/dashboard/agents" },
    { title: "Domain search", icon: Globe, href: "/dashboard/domains" },
  ];
  const projectStates = useMemo(
    () =>
      projects.map((project) => {
        const session = getSession(project.id);
        const generating =
          project.status === "generating" ||
          session?.status === "running" ||
          session?.status === "queued";
        return {
          project,
          session,
          status: generating ? ("generating" as const) : project.status,
        };
      }),
    [projects, getSession],
  );
  const query = searchQuery.trim().toLowerCase();
  const filteredProjects = projectStates.filter(
    ({ project, status }) =>
      [
        project.title || project.name,
        project.description,
        ...getTechTags(project),
      ].some((value) => value?.toLowerCase().includes(query)) &&
      (statusFilter === "all" ||
        statusFilter === status ||
        (statusFilter === "active" &&
          (status === "generating" || status === "completed"))),
  ).sort((a, b) => sort === "name" ? (a.project.title || a.project.name || "").localeCompare(b.project.title || b.project.name || "") : Date.parse(b.project.updatedAt) - Date.parse(a.project.updatedAt));
  const metrics = [
    { label: "Projects", value: projects.length },
    {
      label: "Generating",
      value: projectStates.filter(({ status }) => status === "generating")
        .length,
    },
    {
      label: "Documents",
      value: projects.reduce(
        (total, project) => total + (project.documentsCount || 0),
        0,
      ),
    },
  ];

  return (
    <div className={styles.dashboardContainer}>
      <header className={styles.heroBanner}>
        <div className={styles.heroContent}>
          <div className={styles.workspaceEyebrow}><span /> ENGINEERING WORKSPACE</div>
          <h1 className={styles.heroHeadline}>Projects overview</h1>
          <p className={styles.heroSubtitle}>
            Manage your ideas, engineering documents and active generation runs.
          </p>
          <div className={styles.heroActions}>
            <Link
              href="/dashboard/projects/new"
              className={styles.heroPrimaryBtn}
            >
              <Plus size={17} aria-hidden="true" /> New project
            </Link>
            <Link href="/#agents" className={styles.heroSecondaryBtn}>
              See how it works <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
        </div>

        <dl className={styles.metrics}>
          {metrics.map(({ label, value }) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{isLoaded ? value : "—"}</dd>
            </div>
          ))}
        </dl>
      </header>

      <section
        className={styles.workspacesSection}
        aria-labelledby="projects-heading"
      >
        <div className={styles.sectionHeaderRow}>
          <h2 id="projects-heading" className={styles.sectionTitle}>
            Projects
          </h2>
        </div>

        {projects.length > 0 ? (
          <>
            {/* Filter Bar */}
            <div className={styles.controlsBar}>
              <div className={styles.searchWrapper}>
                <Search size={15} className={styles.searchIcon} />
                <input
                  type="text"
                  placeholder="Search projects"
                  aria-label="Search projects by title, description, or stack"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className={styles.filterInput}
                />
                {searchQuery && (
                  <button
                    type="button"
                    className={styles.clearSearchBtn}
                    aria-label="Clear project search"
                    onClick={() => setSearchQuery("")}
                  >
                    ×
                  </button>
                )}
              </div>

              <div className={styles.filterPills}>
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
                    aria-pressed={statusFilter === tab.id}
                    onClick={() => setStatusFilter(tab.id)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.viewToolbar}>
              <span aria-live="polite">{filteredProjects.length} {filteredProjects.length === 1 ? "project" : "projects"}</span>
              <div className={styles.viewControls}>
                <label className={styles.sortControl}><ArrowDownWideNarrow size={15} /><select aria-label="Sort projects" value={sort} onChange={e => setSort(e.target.value === "name" ? "name" : "recent")}><option value="recent">Recently updated</option><option value="name">Name A–Z</option></select></label>
                <div className={styles.viewSwitch} aria-label="Project view">
                  <button type="button" aria-label="List view" aria-pressed={view === "list"} onClick={() => setView("list")}><List size={17}/></button>
                  <button type="button" aria-label="Grid view" aria-pressed={view === "grid"} onClick={() => setView("grid")}><LayoutGrid size={16}/></button>
                </div>
              </div>
            </div>
            {view === "list" && filteredProjects.length > 0 && <div className={styles.listHeading} aria-hidden="true"><span>Project</span><span>Progress</span><span>Updated</span></div>}
            <div className={view === "list" ? styles.projectsList : styles.projectsGrid}>
              {filteredProjects.map(
                ({ project, session, status: projectStatus }) => {
                  const generating = projectStatus === "generating";
                  const status = STATUS_MAP[projectStatus];
                  const progress = getDisplayProgress(
                    generating ? { ...project, status: "generating" } : project,
                    session?.progress,
                  );
                  return (
                    <div key={project.id} className={styles.projectItem}>
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(project.id)}
                        aria-label={`Delete ${project.title || project.name}`}
                        className={styles.deleteProject}
                      >
                        <Trash2 size={11} />
                      </button>

                      <Link
                        href={projectCardHref(project, generating)}
                        className={styles.cardLink}
                      >
                        <div className={styles.projectCard}>
                          <div className={styles.cardHeaderRow}>
                            <div className={styles.cardTitleBox}>
                              <div className={styles.projectIconBadge}>
                                <Bot size={18} />
                              </div>
                              <div>
                                <h3 className={styles.cardTitle}>
                                  {project.title || project.name}
                                </h3>
                                <span className={styles.cardSubId}>
                                  ID: {project.id.slice(0, 8).toUpperCase()}
                                </span>
                              </div>
                            </div>

                            <div className={status.badgeClass}>
                              <span className={status.dotClass} />
                              <span>{status.label}</span>
                            </div>
                          </div>

                          <p className={styles.cardDesc}>
                            {project.description}
                          </p>

                          <div
                            className={styles.progressContainer}
                          >
                            <div className={styles.progressLabelRow}>
                              <span>
                                Status: <strong>{status.label}</strong>
                              </span>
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
                },
              )}
            </div>
            {filteredProjects.length === 0 && (
              <p className={styles.emptyState} role="status">
                No projects match your search or filters.
              </p>
            )}
          </>
        ) : (
          <div className={styles.emptyState}>
            {!isLoaded ? (
              <p role="status">Loading projects…</p>
            ) : (
              <>
                <Folder size={22} aria-hidden="true" />
                <h3>No projects yet</h3>
                <p>Start from an idea or choose a template below.</p>
                <Link
                  href="/dashboard/projects/new"
                  className={styles.browseAllLink}
                >
                  Create your first project{" "}
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </>
            )}
          </div>
        )}
      </section>

      <nav aria-label="Workspace tools" className={styles.tools}>
        {tools.map(({ title, href, icon: Icon }) => (
          <Link key={href} href={href} className={styles.toolLink}>
            <Icon size={18} aria-hidden="true" />
            <span>{title}</span>
            <ArrowUpRight size={15} aria-hidden="true" />
          </Link>
        ))}
      </nav>

      <section
        className={styles.templatesSection}
        aria-labelledby="templates-heading"
      >
        <div className={styles.sectionHeaderRow}>
          <div>
            <h2 id="templates-heading" className={styles.sectionTitle}>
              Start from a template
            </h2>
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
      </section>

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
              initial={{ scale: reduceMotion ? 1 : 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: reduceMotion ? 1 : 0.9, opacity: 0 }}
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
              <Trash2
                size={28}
                color="#dc2626"
                style={{ marginBottom: "12px" }}
              />
              <h3
                style={{
                  fontSize: "17px",
                  fontWeight: "800",
                  color: "#0a0a0a",
                  marginBottom: "8px",
                }}
              >
                Delete Workspace?
              </h3>
              <p
                style={{
                  fontSize: "13px",
                  color: "#64748b",
                  marginBottom: "22px",
                }}
              >
                This will permanently remove the workspace and all generated
                architecture blueprints.
              </p>
              <div
                style={{
                  display: "flex",
                  gap: "10px",
                  justifyContent: "center",
                }}
              >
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
                          description:
                            err.message || "An unexpected error occurred.",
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
