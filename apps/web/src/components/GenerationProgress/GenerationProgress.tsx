"use client";

import {
  ArrowUpRight,
  BookOpen,
  Check,
  Copy,
  Cpu,
  Download,
  DownloadCloud,
  FileText,
  Globe,
  Loader2,
  Sparkles,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { useGeneration } from "@/context/GenerationContext";
import { getApiBaseUrl } from "@/lib/api/base-url";
import { getBearerToken } from "@/lib/api/client";
import { buildGenerationDocs, type GenerationDoc } from "@/lib/generationDocs";

import styles from "./GenerationProgress.module.css";

export type AgentType =
  | "analyzer"
  | "business_analysis"
  | "prd"
  | "user_stories"
  | "architecture"
  | "database"
  | "backend"
  | "frontend"
  | "api"
  | "security"
  | "roadmap"
  | "prompt_generator"
  | "validation";

export type JobStatus = "queued" | "running" | "completed" | "failed" | "cancelled" | "generating";

export interface ProgressUpdate {
  jobId: string;
  projectId: string;
  status: JobStatus;
  currentAgent?: AgentType;
  currentAgentStatus?: "waiting" | "scheduled" | "running" | "generating" | "validating" | "completed" | "failed";
  completedAgents: AgentType[];
  failedAgents: AgentType[];
  progress: number;
  totalTokens: number;
  message?: string;
  error?: string;
  timestamp: string;
}

interface GenerationProgressProps {
  jobId: string;
  onComplete?: () => void;
  onError?: (error: string) => void;
  onProgress?: (update: ProgressUpdate) => void;
  onOpenDocument?: (document: GenerationDoc) => void;
}

function DocCard({
  doc,
  onOpen,
}: {
  doc: GenerationDoc;
  onOpen?: (document: GenerationDoc) => void;
}) {
  const [copied, setCopied] = useState(false);
  const ready = doc.status === "ready" && Boolean(doc.content);

  const handleCopy = async () => {
    if (!ready) return;
    await navigator.clipboard.writeText(doc.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = () => {
    if (!ready) return;
    const blob = new Blob([doc.content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${doc.title.replace(/\s+/g, "_")}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={styles.docCard}>
      <div className={styles.docCardHeader}>
        <div className={styles.docCardIcon} style={{ background: `${doc.iconColor}20`, color: doc.iconColor }}>
          <FileText size={16} />
        </div>
        <div className={styles.docBadgeContainer}>
          {doc.aiModel && (
            <span className={styles.modelBadge}>
              <Cpu size={10} />
              {doc.aiModel.split("/").pop() || doc.aiModel}
            </span>
          )}
          <div
            className={`${styles.docStatusBadge} ${
              doc.status === "generating"
                ? styles.docStatusGen
                : doc.status === "failed"
                  ? styles.docStatusFailed
                  : doc.status === "pending"
                    ? styles.docStatusPending
                    : ""
            }`}
          >
            {doc.status === "generating" ? (
              <Loader2 size={10} className={styles.spin} />
            ) : doc.status === "failed" ? (
              <XCircle size={10} />
            ) : doc.status === "pending" ? null : (
              <Check size={10} />
            )}
            <span>
              {doc.status === "generating"
                ? "Generating"
                : doc.status === "failed"
                  ? "Failed"
                  : doc.status === "pending"
                    ? "Queued"
                    : "Ready"}
            </span>
          </div>
        </div>
      </div>
      <h3 className={styles.docCardTitle}>{doc.title}</h3>
      <div className={styles.docCardActions}>
        <button
          type="button"
          className={styles.docOpenBtn}
          onClick={() => onOpen?.(doc)}
          disabled={!ready}
        >
          <BookOpen size={13} />
          <span>Open</span>
        </button>
        <button type="button" className={styles.docIconBtn} onClick={() => void handleCopy()} disabled={!ready}>
          {copied ? <Check size={13} /> : <Copy size={13} />}
        </button>
        <button type="button" className={styles.docIconBtn} onClick={handleDownload} disabled={!ready}>
          <Download size={13} />
        </button>
      </div>
    </div>
  );
}

export default function GenerationProgress({
  jobId,
  onComplete,
  onError,
  onProgress,
  onOpenDocument,
}: GenerationProgressProps) {
  const { sessions, attachProject } = useGeneration();
  const session = Object.values(sessions).find((item) => item.jobId === jobId);

  useEffect(() => {
    if (session) return;
    let cancelled = false;

    const poll = async () => {
      try {
        const token = await getBearerToken();
        if (!token) return;
        const res = await fetch(`${getApiBaseUrl()}/generation/${jobId}/status`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok || cancelled) return;
        const job = (await res.json()) as ProgressUpdate;
        if (job.projectId) {
          await attachProject(job.projectId);
        }
        onProgress?.(job);
        if (job.status === "completed") onComplete?.();
        if (job.status === "failed" && job.error) onError?.(job.error);
      } catch {
        /* keep showing placeholders */
      }
    };

    void poll();
    const id = window.setInterval(() => {
      void poll();
    }, 4000);
    return () => {
      cancelled = true;
      window.clearInterval(id);
    };
  }, [attachProject, jobId, onComplete, onError, onProgress, session]);

  const documents =
    session?.documents?.length
      ? session.documents
      : buildGenerationDocs({
          enabledAgents: session?.enabledAgents || [],
          completedAgents: session?.completedAgents || [],
          failedAgents: session?.failedAgents || [],
          currentAgent: session?.currentAgent,
          apiDocs: [],
          jobFailed: session?.status === "failed" || session?.status === "cancelled",
        });

  const progress = session?.progress ?? 0;
  const status = session?.status ?? "running";
  const completed = status === "completed";
  const domains = session?.domains || [];
  const readyCount = documents.filter((doc) => doc.status === "ready").length;

  const handleDownloadAll = () => {
    documents
      .filter((doc) => doc.status === "ready" && doc.content)
      .forEach((doc) => {
        const blob = new Blob([doc.content], { type: "text/markdown" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `${doc.title.replace(/\s+/g, "_")}.md`;
        a.click();
        URL.revokeObjectURL(url);
      });
  };

  return (
    <div className={styles.liveWrap}>
      <div className={styles.sectionBlock}>
        <div className={styles.sectionBlockHeader}>
          <div className={styles.sectionBlockTitle}>
            <Sparkles size={15} className={styles.sectionIcon} />
            <h2>Generated Documents</h2>
            <span className={styles.docCount}>{readyCount} {readyCount === 1 ? "file" : "files"}</span>
          </div>
          <div className={styles.headerActions}>
            <button
              type="button"
              className={styles.downloadAllBtn}
              onClick={handleDownloadAll}
              disabled={readyCount === 0}
            >
              <DownloadCloud size={14} />
              <span>Download All</span>
            </button>
            {completed && session?.projectId && (
              <Link href={`/dashboard/projects/${session.projectId}`} className={styles.workspaceBtn}>
                <ArrowUpRight size={14} />
                <span>Open Workspace</span>
              </Link>
            )}
          </div>
        </div>

        <div className={styles.docsGrid}>
          {documents.map((doc) => (
            <DocCard key={doc.id} doc={doc} onOpen={onOpenDocument} />
          ))}
        </div>
      </div>

      {completed && domains.length > 0 && (
        <div className={styles.sectionBlock}>
          <div className={styles.sectionBlockHeader}>
            <div className={styles.sectionBlockTitle}>
              <Globe size={15} className={styles.sectionIcon} />
              <h2>Matched Domains</h2>
              <span className={styles.docCount}>
                {domains.filter((d) => d.available).length} available
              </span>
            </div>
          </div>
          <div className={styles.domainsSection}>
            <div className={styles.domainsList}>
              {domains.map((domain) => (
                <div
                  key={domain.name}
                  className={`${styles.domainRow} ${!domain.available ? styles.domainUnavailable : ""}`}
                >
                  <div className={styles.domainNameGroup}>
                    <span className={styles.domainName}>{domain.name}</span>
                    {!domain.available && <span className={styles.domainTakenBadge}>Taken</span>}
                  </div>
                  <div className={styles.domainRight}>
                    <span className={styles.domainPrice}>{domain.price}</span>
                    {domain.available && (
                      <a
                        href={`https://www.namecheap.com/domains/registration/results/?domain=${domain.name}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={styles.domainRegisterBtn}
                      >
                        <span>Register</span>
                        <ArrowUpRight size={11} />
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <div className={styles.domainSideCard}>
              <div className={styles.domainSideIcon}>
                <Globe size={20} />
              </div>
              <p className={styles.domainSideTitle}>Need a perfect domain?</p>
              <p className={styles.domainSideText}>
                Paste your idea into the Domain Search page to get AI-powered, brand-ready domain
                suggestions tailored to your vision.
              </p>
              <Link href="/dashboard/domains" className={styles.domainSideBtn}>
                <span>Open Domain Search</span>
                <ArrowUpRight size={14} />
              </Link>
            </div>
          </div>
        </div>
      )}

      {!completed && (
        <p className={styles.liveHint}>{Math.round(progress)}% complete</p>
      )}
    </div>
  );
}
