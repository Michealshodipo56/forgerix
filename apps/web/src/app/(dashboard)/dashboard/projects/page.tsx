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
import { ConfirmModal } from "@/components/feedback/ConfirmModal";
import { useToast } from "@/components/feedback/Toast";
import { Badge } from "@/components/foundation/Badge";
import { Button } from "@/components/foundation/Button";
import { useProjects } from "@/context/ProjectsContext";
import type { Project as ContextProject } from "@/lib/projects";

import styles from "./page.module.css";

// ── Types ─────────────────────────────────────────────────────────────────────
type ProjectStatus = "draft" | "generating" | "completed" | "failed";
type SortKey = "updatedAt" | "title" | "generationCount";

interface ProjectDisplay {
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

const PAGE_SIZE = 10;

// ── Project Row ────────────────────────────────────────────────────────────────
function ProjectRow({
  project,
  onDeleteRequest,
}: {
  project: ProjectDisplay;
  onDeleteRequest: (id: string) => void;
}) {
  const status = STATUS_MAP[project.status] || STATUS_MAP.draft;
  const href = project.status === "generating"
    ? `/dashboard/projects/new?project=${project.id}`
    : `/dashboard/projects/${project.id}`;

  return (
    <Link href={href} passHref>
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
                type="button"
                className={styles.deleteBtn}
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onDeleteRequest(project.id);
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
    <div className={styles.empty}>
      <Folder size={40} className={styles.emptyIcon} />
      {query ? (
        <>
          <h3 className="heading-3">No matching projects</h3>
          <p className="body" style={{ color: "var(--text-secondary)" }}>
            No projects matched &ldquo;{query}&rdquo;. Try a different search term.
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
  const { projects: contextProjects, deleteProject } = useProjects();
  const { toast } = useToast();

  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<ProjectStatus | "all">("all");
  const [sortKey, setSortKey] = useState<SortKey>("updatedAt");
  const [page, setPage] = useState(1);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const displayList: ProjectDisplay[] = useMemo(() => {
    return contextProjects.map((p: ContextProject) => ({
      id: p.id,
      title: p.name || (p as unknown as { title?: string }).title || "Untitled",
      description: p.description || "",
      status: (p.status as ProjectStatus) || "draft",
      scaleTarget: p.scaleTarget || "medium",
      generationCount: p.generationCount || 0,
      updatedAt: p.updatedAt || new Date().toISOString(),
    }));
  }, [contextProjects]);

  const filtered = useMemo(() => {
    let list = displayList;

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
  }, [displayList, query, statusFilter, sortKey]);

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

  const handleDeleteConfirm = () => {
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
            {displayList.length} project{displayList.length !== 1 ? "s" : ""}{" "}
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
                type="button"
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
            <ProjectRow
              key={p.id}
              project={p}
              onDeleteRequest={(id) => setConfirmDeleteId(id)}
            />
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
