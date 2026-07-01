"use client";

import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  Code2,
  Copy,
  Download,
  Edit2,
  Folder,
  Layers,
  Loader2,
  RefreshCw,
  Server,
  Trash2,
  XCircle,
  Zap,
} from "lucide-react";
import React, { useState } from "react";

import { Badge } from "@/components/foundation/Badge";
import { Button } from "@/components/foundation/Button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/data-display/Card";
import styles from "./page.module.css";

// ── Types ─────────────────────────────────────────────────────────────────────
type ProjectStatus = "draft" | "generating" | "completed" | "failed";

interface TechStack {
  frontend: string[];
  backend: string[];
  database: string[];
  infrastructure: string[];
}

interface ProjectDetail {
  id: string;
  title: string;
  description: string;
  status: ProjectStatus;
  scaleTarget: string;
  generationCount: number;
  isPublic: boolean;
  updatedAt: string;
  createdAt: string;
  techStack: TechStack;
  generatedSpec?: string;
}

// ── Mock data ─────────────────────────────────────────────────────────────────
const MOCK_PROJECT: ProjectDetail = {
  id: "1",
  title: "AI-Powered E-Commerce Platform",
  description:
    "Full-stack e-commerce with Stripe payment integration, AI-driven product recommendations, inventory management, and a multi-vendor marketplace system.",
  status: "completed",
  scaleTarget: "large",
  generationCount: 3,
  isPublic: false,
  updatedAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(),
  createdAt: new Date(Date.now() - 7 * 86400 * 1000).toISOString(),
  techStack: {
    frontend: ["Next.js 14", "TypeScript", "Tailwind CSS", "shadcn/ui"],
    backend: ["Node.js", "Fastify", "Redis", "BullMQ"],
    database: ["PostgreSQL", "Drizzle ORM", "Redis Cache"],
    infrastructure: ["Docker", "Kubernetes", "Nginx", "GitHub Actions"],
  },
  generatedSpec: `# AI-Powered E-Commerce Platform — Architecture Specification

## Overview
A scalable multi-vendor marketplace designed for 100k+ concurrent users, featuring real-time inventory updates, AI-powered recommendation engine, and Stripe-powered checkout.

## Core Modules
1. **Product Catalog Service** — ElasticSearch-backed search, faceted filtering, CDN-cached images
2. **Order Management** — Saga pattern for distributed transactions, event-sourced order history
3. **AI Recommendation Engine** — Collaborative filtering + content-based hybrid model via Python microservice
4. **Payment Gateway** — Stripe Connect for multi-vendor payouts, idempotent webhook handling
5. **Inventory Manager** — Optimistic UI with distributed locking via Redis

## Database Schema (key tables)
- \`users\`, \`vendors\`, \`products\`, \`product_variants\`, \`orders\`, \`order_items\`, \`payments\`

## API Design
RESTful endpoints under \`/api/v1\` with JSON:API conventions. WebSocket channel for real-time inventory and order status.

## Security Considerations
- JWT + refresh token rotation
- PCI-DSS compliant payment handling (no card data stored)
- Row-level security in PostgreSQL
- Rate limiting: 100 req/min per IP, 1000 req/min per authenticated user
`,
};

const STATUS_MAP: Record<
  ProjectStatus,
  {
    label: string;
    variant: "default" | "success" | "warning" | "error" | "info";
    icon: React.ReactNode;
  }
> = {
  draft: { label: "Draft", variant: "default", icon: <Folder size={14} /> },
  generating: {
    label: "Generating",
    variant: "info",
    icon: <Loader2 size={14} className={styles.spin} />,
  },
  completed: {
    label: "Completed",
    variant: "success",
    icon: <CheckCircle2 size={14} />,
  },
  failed: { label: "Failed", variant: "error", icon: <XCircle size={14} /> },
};

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  return `${Math.floor(hrs / 24)}d ago`;
}

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

// ── Tech Stack Section ────────────────────────────────────────────────────────
const STACK_ICONS: Record<string, React.ReactNode> = {
  frontend: <Code2 size={16} />,
  backend: <Server size={16} />,
  database: <Layers size={16} />,
  infrastructure: <Zap size={16} />,
};

function TechStackSection({ stack }: { stack: TechStack }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Tech Stack</CardTitle>
      </CardHeader>
      <CardContent>
        <div className={styles.stackGrid}>
          {(Object.entries(stack) as [keyof TechStack, string[]][]).map(
            ([category, items]) => (
              <div key={category} className={styles.stackGroup}>
                <div className={styles.stackGroupLabel}>
                  {STACK_ICONS[category]}
                  <span>
                    {category.charAt(0).toUpperCase() + category.slice(1)}
                  </span>
                </div>
                <div className={styles.stackTags}>
                  {items.map((item) => (
                    <span key={item} className={styles.stackTag}>
                      {item}
                    </span>
                  ))}
                </div>
              </div>
            ),
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// ── Spec Viewer ────────────────────────────────────────────────────────────────
function SpecViewer({ spec }: { spec: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(spec);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <Card>
      <CardHeader>
        <div className={styles.specHeader}>
          <CardTitle>Generated Specification</CardTitle>
          <div className={styles.specActions}>
            <Button variant="ghost" size="sm" onClick={handleCopy}>
              <Copy size={14} style={{ marginRight: "var(--spacing-1)" }} />
              {copied ? "Copied!" : "Copy"}
            </Button>
            <Button variant="ghost" size="sm">
              <Download size={14} style={{ marginRight: "var(--spacing-1)" }} />
              Export
            </Button>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <pre className={styles.specContent}>{spec}</pre>
      </CardContent>
    </Card>
  );
}

// ── Page ──────────────────────────────────────────────────────────────────────
export default function ProjectDetailPage() {
  const project = MOCK_PROJECT;
  const status = STATUS_MAP[project.status];

  return (
    <div className={styles.container}>
      {/* Breadcrumb */}
      <Link href="/dashboard/projects" className={styles.back}>
        <ArrowLeft size={16} />
        Back to Projects
      </Link>

      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerInfo}>
          <div className={styles.titleRow}>
            <h1 className="heading-1">{project.title}</h1>
            <Badge variant={status.variant}>
              <span className={styles.badgeInner}>
                {status.icon}
                {status.label}
              </span>
            </Badge>
          </div>
          <p
            className="body"
            style={{
              color: "var(--text-secondary)",
              marginTop: "var(--spacing-2)",
            }}
          >
            {project.description}
          </p>
          <div className={styles.metaRow}>
            <span className={styles.metaItem}>
              <Clock size={13} />
              Updated {timeAgo(project.updatedAt)}
            </span>
            <span className={styles.metaSep}>·</span>
            <span className={styles.metaItem}>
              Created {fmtDate(project.createdAt)}
            </span>
            <span className={styles.metaSep}>·</span>
            <span className={styles.metaItem}>
              Scale: <strong>{project.scaleTarget}</strong>
            </span>
            <span className={styles.metaSep}>·</span>
            <span className={styles.metaItem}>
              <RefreshCw size={13} />
              {project.generationCount} generation
              {project.generationCount !== 1 ? "s" : ""}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className={styles.headerActions}>
          <Button variant="outline" size="sm">
            <Edit2 size={14} style={{ marginRight: "var(--spacing-1)" }} />
            Edit
          </Button>
          <Link href={`/dashboard/projects/${project.id}/generate`}>
            <Button size="sm">
              <RefreshCw size={14} style={{ marginRight: "var(--spacing-1)" }} />
              Regenerate
            </Button>
          </Link>
          <Button variant="destructive" size="sm">
            <Trash2 size={14} />
          </Button>
        </div>
      </div>

      {/* Body */}
      <div className={styles.body}>
        {/* Main */}
        <div className={styles.main}>
          {project.generatedSpec ? (
            <SpecViewer spec={project.generatedSpec} />
          ) : (
            <Card>
              <CardContent
                style={{ textAlign: "center", padding: "var(--spacing-12)" }}
              >
                {project.status === "draft" ? (
                  <>
                    <Folder
                      size={40}
                      style={{
                        color: "var(--text-muted)",
                        marginBottom: "var(--spacing-3)",
                      }}
                    />
                    <p
                      className="heading-4"
                      style={{ marginBottom: "var(--spacing-2)" }}
                    >
                      No specification yet
                    </p>
                    <p
                      className="body"
                      style={{
                        color: "var(--text-secondary)",
                        marginBottom: "var(--spacing-4)",
                      }}
                    >
                      Click &ldquo;Generate Specification&rdquo; to start the AI-powered
                      generation pipeline.
                    </p>
                    <Link href={`/dashboard/projects/${project.id}/generate`}>
                      <Button>
                        <Zap
                          size={16}
                          style={{ marginRight: "var(--spacing-2)" }}
                        />
                        Generate Specification
                      </Button>
                    </Link>
                  </>
                ) : (
                  <>
                    <Loader2
                      size={40}
                      className={styles.spin}
                      style={{
                        color: "var(--primary-500)",
                        marginBottom: "var(--spacing-3)",
                      }}
                    />
                    <p className="heading-4">Generating your specification…</p>
                    <p
                      className="body"
                      style={{
                        color: "var(--text-secondary)",
                        marginTop: "var(--spacing-2)",
                      }}
                    >
                      This usually takes 15–30 seconds.
                    </p>
                  </>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Sidebar */}
        <aside className={styles.sidebar}>
          <TechStackSection stack={project.techStack} />

          <Card>
            <CardHeader>
              <CardTitle>Details</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className={styles.detailList}>
                <div className={styles.detailRow}>
                  <dt>Status</dt>
                  <dd>
                    <Badge variant={status.variant}>
                      <span className={styles.badgeInner}>
                        {status.icon}
                        {status.label}
                      </span>
                    </Badge>
                  </dd>
                </div>
                <div className={styles.detailRow}>
                  <dt>Scale</dt>
                  <dd>{project.scaleTarget}</dd>
                </div>
                <div className={styles.detailRow}>
                  <dt>Visibility</dt>
                  <dd>{project.isPublic ? "Public" : "Private"}</dd>
                </div>
                <div className={styles.detailRow}>
                  <dt>Generations</dt>
                  <dd>{project.generationCount}</dd>
                </div>
                <div className={styles.detailRow}>
                  <dt>Created</dt>
                  <dd>{fmtDate(project.createdAt)}</dd>
                </div>
                <div className={styles.detailRow}>
                  <dt>Updated</dt>
                  <dd>{fmtDate(project.updatedAt)}</dd>
                </div>
              </dl>
            </CardContent>
          </Card>
        </aside>
      </div>
    </div>
  );
}
