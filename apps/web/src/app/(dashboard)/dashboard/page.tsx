"use client";

import {
  Plus,
  Folder,
  Clock,
  CheckCircle2,
  Loader2,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import React from "react";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/data-display/Card";
import { Badge } from "@/components/foundation/Badge";
import { Button } from "@/components/foundation/Button";
import { Skeleton } from "@/components/foundation/Skeleton";

import styles from "./page.module.css";

// ── Types ────────────────────────────────────────────────────────────────────
type ProjectStatus = "draft" | "generating" | "completed" | "failed";

interface Project {
  id: string;
  title: string;
  description: string;
  status: ProjectStatus;
  scaleTarget: string;
  generationCount: number;
  updatedAt: string;
}

// ── Helpers ──────────────────────────────────────────────────────────────────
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

// ── Mock data (will be replaced with API calls in Phase 3 wiring) ─────────────
const MOCK_PROJECTS: Project[] = [
  {
    id: "1",
    title: "AI-Powered E-Commerce Platform",
    description:
      "Full-stack e-commerce with Stripe, product catalog, and AI recommendations.",
    status: "completed",
    scaleTarget: "large",
    generationCount: 3,
    updatedAt: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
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
    updatedAt: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
  },
];

// ── Stat Card ────────────────────────────────────────────────────────────────
interface StatCardProps {
  label: string;
  value: number;
  subLabel: string;
}
function StatCard({ label, value, subLabel }: StatCardProps) {
  return (
    <Card>
      <CardContent style={{ paddingTop: "var(--spacing-4)" }}>
        <p
          className="label"
          style={{
            color: "var(--text-secondary)",
            marginBottom: "var(--spacing-1)",
          }}
        >
          {label}
        </p>
        <p
          style={{
            fontSize: "var(--text-3xl)",
            fontWeight: "var(--font-weight-bold)",
            color: "var(--text-primary)",
            lineHeight: 1,
          }}
        >
          {value}
        </p>
        <p
          className="body-small"
          style={{ color: "var(--text-muted)", marginTop: "var(--spacing-1)" }}
        >
          {subLabel}
        </p>
      </CardContent>
    </Card>
  );
}

// ── Project Card ─────────────────────────────────────────────────────────────
function ProjectCard({ project }: { project: Project }) {
  const status = STATUS_MAP[project.status];
  return (
    <Link
      href={`/dashboard/projects/${project.id}`}
      className={styles.cardLink}
    >
      <Card interactive className={styles.projectCard}>
        <CardHeader>
          <div className={styles.cardTop}>
            <CardTitle>{project.title}</CardTitle>
            <Badge variant={status.variant}>
              <span className={styles.badgeInner}>
                {status.icon}
                {status.label}
              </span>
            </Badge>
          </div>
          <CardDescription>{project.description}</CardDescription>
        </CardHeader>
        <CardContent>
          <div className={styles.cardMeta}>
            <span className={styles.metaItem}>
              <Clock size={12} />
              {timeAgo(project.updatedAt)}
            </span>
            <span className={styles.metaItem}>
              Scale: <strong>{project.scaleTarget}</strong>
            </span>
            <span className={styles.metaItem}>
              {project.generationCount} generation
              {project.generationCount !== 1 ? "s" : ""}
            </span>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
}

// ── Empty State ───────────────────────────────────────────────────────────────
function EmptyState() {
  return (
    <div className={styles.emptyState}>
      <div className={styles.emptyIcon}>
        <Folder size={40} />
      </div>
      <h3 className="heading-3">No projects yet</h3>
      <p
        className="body"
        style={{
          color: "var(--text-secondary)",
          maxWidth: 400,
          textAlign: "center",
        }}
      >
        Create your first project blueprint and let the AI pipeline generate
        your entire software architecture.
      </p>
      <Button style={{ marginTop: "var(--spacing-4)" }}>
        <Plus size={16} style={{ marginRight: "var(--spacing-2)" }} />
        Create your first project
      </Button>
    </div>
  );
}

// ── Loading Skeleton ──────────────────────────────────────────────────────────
function ProjectCardSkeleton() {
  return (
    <Card>
      <CardHeader>
        <Skeleton
          style={{ height: 20, width: "60%", marginBottom: "var(--spacing-2)" }}
        />
        <Skeleton style={{ height: 14, width: "100%" }} />
        <Skeleton
          style={{ height: 14, width: "80%", marginTop: "var(--spacing-1)" }}
        />
      </CardHeader>
      <CardContent>
        <Skeleton style={{ height: 12, width: "40%" }} />
      </CardContent>
    </Card>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function DashboardPage() {
  const projects = MOCK_PROJECTS;
  const isLoading = false;

  const stats = [
    { label: "Total Projects", value: projects.length, subLabel: "All time" },
    {
      label: "Completed",
      value: projects.filter((p) => p.status === "completed").length,
      subLabel: "Ready to export",
    },
    {
      label: "Generating",
      value: projects.filter((p) => p.status === "generating").length,
      subLabel: "In progress",
    },
    {
      label: "Generations Run",
      value: projects.reduce((a, p) => a + p.generationCount, 0),
      subLabel: "Total runs",
    },
  ];

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <div>
          <h1
            className="heading-1"
            style={{ marginBottom: "var(--spacing-1)" }}
          >
            Dashboard
          </h1>
          <p className="body" style={{ color: "var(--text-secondary)" }}>
            Welcome back. Here&apos;s an overview of your projects.
          </p>
        </div>
        <Button>
          <Plus size={16} style={{ marginRight: "var(--spacing-2)" }} />
          New Project
        </Button>
      </div>

      {/* Stats Row */}
      <div className={styles.statsGrid}>
        {stats.map((s) => (
          <StatCard key={s.label} {...s} />
        ))}
      </div>

      {/* Recent Projects */}
      <section>
        <div className={styles.sectionHeader}>
          <h2 className="heading-3">Recent Projects</h2>
          <Link href="/dashboard/projects" className={styles.viewAll}>
            View all →
          </Link>
        </div>

        {isLoading ? (
          <div className={styles.grid}>
            {[1, 2, 3].map((i) => (
              <ProjectCardSkeleton key={i} />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <EmptyState />
        ) : (
          <div className={styles.grid}>
            {projects.map((p) => (
              <ProjectCard key={p.id} project={p} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
