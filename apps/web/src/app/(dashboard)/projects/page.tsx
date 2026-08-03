"use client";

import {
  CheckCircle2,
  Clock,
  Folder,
  Loader2,
  Plus,
  Search,
  SlidersHorizontal,
  Trash2,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import React, { useMemo, useState } from "react";

import { Card, CardContent } from "@/components/data-display/Card";
import { Badge } from "@/components/foundation/Badge";
import { Button } from "@/components/foundation/Button";

import styles from "./page.module.css";

// ── Types ─────────────────────────────────────────────────────────────────────
type ProjectStatus = "draft" | "generating" | "completed" | "failed";
type SortKey = "updatedAt" | "title" | "generationCount";

interface Project {
  id: string;
  title: string;
  description: string;
  status: ProjectStatus;
  scaleTarget: string;
  generationCount: number;
  updatedAt: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────
const STATUS_MAP: Record<
  ProjectStatus,
  {
    label: string;
    variant: "default" | "success" | "warning" | "error" | "info";
    icon: React.ReactNode;
  }
> = {
  draft: { label: "Draft", variant: "default", icon: <Folder size={12} /> },
  generating: {
    label: "Generating",
    variant: "info",
    icon: <Loader2 size={12} />,
  },
  completed: {
    label: "Completed",
    variant: "success",
    icon: <CheckCircle2 size={12} />,
  },
  failed: { label: "Failed", variant: "error", icon: <XCircle size={12} /> },
};

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

// ── Mock data ─────────────────────────────────────────────────────────────────
const ALL_PROJECTS: Project[] = [
  {
    id: "1",
    title: "AI-Powered E-Commerce Platform",
    description:
      "Full-stack e-commerce with Stripe, product catalog, and AI recommendations.",
    status: "completed",
    scaleTarget: "large",
    generationCount: 3,
    updatedAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
  },
  {
    id: "2",
    title: "SaaS Analytics Dashboard",
    description:
      "Real-time analytics and reporting platform for B2B customers.",
    status: "generating",
    scaleTarget: "medium",
    generationCount: 1,
    updatedAt: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
  },
  {
    id: "3",
    title: "Healthcare Booking System",
    description:
      "HIPAA-compliant appointment scheduling and telemedicine platform.",
    status: "draft",
    scaleTarget: "enterprise",
    generationCount: 0,
    updatedAt: new Date(Date.now() - 86400 * 1000).toISOString(),
  },
  {
    id: "4",
    title: "Community Forum Platform",
    description:
      "Threaded discussions, voting, and moderation tools for developer communities.",
    status: "completed",
    scaleTarget: "medium",
    generationCount: 2,
    updatedAt: new Date(Date.now() - 3 * 86400 * 1000).toISOString(),
  },
  {
    id: "5",
    title: "Supply Chain Tracker",
    description:
      "End-to-end supply chain visibility with IoT integration and analytics.",
    status: "failed",
    scaleTarget: "enterprise",
    generationCount: 1,
    updatedAt: new Date(Date.now() - 5 * 86400 * 1000).toISOString(),
  },
];

const PAGE_SIZE = 4;

// ── Project Row ────────────────────────────────────────────────────────────────
function ProjectRow({ project }: { project: Project }) {
  const status = STATUS_MAP[project.status];
  return (
    <Link href={`/dashboard/projects/${project.id}`} className={styles.rowLink}>
      <Card interactive className={styles.projectRow}>
        <CardContent style={{ paddingTop: "var(--spacing-4)" }}>
          <div className={styles.rowInner}>
            <div className={styles.rowInfo}>
              <div className={styles.rowTitle}>
                <span className="heading-4">{project.title}</span>
                <Badge variant={status.variant}>
                  <span className={styles.badgeInner}>
                    {status.icon}
                    {status.label}
                  </span>
                </Badge>
              </div>
              <p
                className="body-small"
                style={{
                  color: "var(--text-secondary)",
                  marginTop: "var(--spacing-1)",
                }}
              >
                {project.description}
              </p>
            </div>
            <div className={styles.rowMeta}>
              <span className={styles.metaItem}>
                <Clock size={12} />
                {timeAgo(project.updatedAt)}
              </span>
              <span className={styles.metaItem}>
                Scale: <strong>{project.scaleTarget}</strong>
              </span>
              <span className={styles.metaItem}>
                {project.generationCount} run
                {project.generationCount !== 1 ? "s" : ""}
              </span>
              <button
                className={styles.deleteBtn}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                aria-label="Delete project"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

// ── Empty State ────────────────────────────────────────────────────────────────
function EmptyState({ query }: { query: string }) {
  return (
    <div className={styles.emptyState}>
      <div className={styles.emptyIcon}>
        <Folder size={36} />
      </div>
      {query ? (
        <>
          <h3 className="heading-3">No results for &ldquo;{query}&rdquo;</h3>
          <p className="body" style={{ color: "var(--text-secondary)" }}>
            Try a different search term or clear your filters.
          </p>
        </>
      ) : (
        <>
          <h3 className="heading-3">No projects yet</h3>
          <p className="body" style={{ color: "var(--text-secondary)" }}>
            Start by creating your first project blueprint.
          </p>
          <Link href="/dashboard/projects/new">
            <Button style={{ marginTop: "var(--spacing-3)" }}>
              <Plus size={16} style={{ marginRight: "var(--spacing-2)" }} />
              New Project
            </Button>
          </Link>
        </>
      )}
    </div>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function ProjectsPage() {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | "all">(
    "all",
  );
  const [sortKey, setSortKey] = useState<SortKey>("updatedAt");
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    let list = ALL_PROJECTS;

    if (query) {
      const q = query.toLowerCase();
      list = list.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q),
      );
    }

    if (statusFilter !== "all") {
      list = list.filter((p) => p.status === statusFilter);
    }

    list = [...list].sort((a, b) => {
      if (sortKey === "title") return a.title.localeCompare(b.title);
      if (sortKey === "generationCount")
        return b.generationCount - a.generationCount;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

    return list;
  }, [query, statusFilter, sortKey]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paginated = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleFilterChange = (val: ProjectStatus | "all") => {
    setStatusFilter(val);
    setPage(1);
  };
  const handleQueryChange = (val: string) => {
    setQuery(val);
    setPage(1);
  };

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <div>
          <h1
            className="heading-1"
            style={{ marginBottom: "var(--spacing-1)" }}
          >
            Projects
          </h1>
          <p className="body" style={{ color: "var(--text-secondary)" }}>
            {ALL_PROJECTS.length} project{ALL_PROJECTS.length !== 1 ? "s" : ""}{" "}
            total
          </p>
        </div>
        <Link href="/dashboard/projects/new">
          <Button>
            <Plus size={16} style={{ marginRight: "var(--spacing-2)" }} />
            New Project
          </Button>
        </Link>
      </div>

      {/* Toolbar */}
      <div className={styles.toolbar}>
        {/* Search */}
        <div className={styles.searchWrap}>
          <Search size={16} className={styles.searchIcon} />
          <input
            className={styles.searchInput}
            placeholder="Search projects…"
            value={query}
            onChange={(e) => handleQueryChange(e.target.value)}
          />
        </div>

        {/* Status filters */}
        <div className={styles.filters}>
          {(["all", "draft", "generating", "completed", "failed"] as const).map(
            (s) => (
              <button
                key={s}
                className={`${styles.filterBtn} ${statusFilter === s ? styles.filterBtnActive : ""}`}
                onClick={() => handleFilterChange(s)}
              >
                {s === "all" ? "All" : STATUS_MAP[s].label}
              </button>
            ),
          )}
        </div>

        {/* Sort */}
        <div className={styles.sortWrap}>
          <SlidersHorizontal size={14} style={{ color: "var(--text-muted)" }} />
          <select
            className={styles.sortSelect}
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as SortKey)}
          >
            <option value="updatedAt">Last updated</option>
            <option value="title">Name A–Z</option>
            <option value="generationCount">Most runs</option>
          </select>
        </div>
      </div>

      {/* List */}
      {paginated.length === 0 ? (
        <EmptyState query={query} />
      ) : (
        <div className={styles.list}>
          {paginated.map((p) => (
            <ProjectRow key={p.id} project={p} />
          ))}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className={styles.pagination}>
          <Button
            variant="outline"
            size="sm"
            disabled={page === 1}
            onClick={() => setPage((p) => p - 1)}
          >
            Previous
          </Button>
          <span
            className="body-small"
            style={{ color: "var(--text-secondary)" }}
          >
            Page {page} of {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page === totalPages}
            onClick={() => setPage((p) => p + 1)}
          >
            Next
          </Button>
        </div>
      )}
    </div>
  );
}
