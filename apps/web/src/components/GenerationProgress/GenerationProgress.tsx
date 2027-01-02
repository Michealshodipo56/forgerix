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
  Loader2,
  Sparkles,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { useToast } from "@/components/feedback/Toast";
import { downloadProjectWordArchive, downloadSavedDocument } from "@/lib/document-download";
import { MatchedDomains } from "@/components/domains/MatchedDomains";
import { useGeneration } from "@/context/GenerationContext";
import { withoutIdeaMashes } from "@/lib/brandDomains";
import { getApiBaseUrl } from "@/lib/api/base-url";
import { getBearerToken } from "@/lib/api/client";
import { buildGenerationDocs, type GenerationDoc } from "@/lib/generationDocs";

import { downloadMarkdownZip } from "@/lib/markdownZip";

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
  | "scalability"
  | "testing"
  | "devops"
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
  const [downloading, setDownloading] = useState(false);
  const { toast } = useToast();
  const ready = doc.status === "ready" && Boolean(doc.content);

  const handleCopy = async () => {
    if (!ready) return;
    await navigator.clipboard.writeText(doc.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownload = async () => {
    if (!ready || downloading) return;
    setDownloading(true);
    try { await downloadSavedDocument(doc.id, doc.title); toast({ title: "Markdown downloaded", variant: "success" }); }
    catch (error) { toast({ title: error instanceof Error ? error.message : "Markdown download failed", variant: "error" }); }
    finally { setDownloading(false); }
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
              {(doc.aiModel.split(":").pop() || doc.aiModel).split("/").pop()?.replace(/^evomap-/, "").replace(/-/g, " ")}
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
        <button type="button" className={styles.docIconBtn} onClick={() => void handleDownload()} disabled={!ready || downloading} aria-label={`Download ${doc.title} as Markdown`} title="Download Markdown">
          {downloading ? <Loader2 size={13} className={styles.spin} /> : <Download size={13} />}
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
          activeAgents: session?.activeAgents,
          apiDocs: [],
          jobFailed: session?.status === "failed" || session?.status === "cancelled",
        });

  const progress = session?.progress ?? 0;
  const status = session?.status ?? "running";
  const completed = status === "completed";
  const domains = withoutIdeaMashes(session?.domains || [], session?.idea || "");
  const readyCount = documents.filter((doc) => doc.status === "ready").length;

  const [zipBusy, setZipBusy] = useState(false);
  const [zipError, setZipError] = useState("");
  const downloadableDocuments = documents.filter((doc) => doc.status === "ready" && doc.content.trim());

  const handleDownloadAll = async (format: "docx" | "markdown" = "markdown") => {
    if (zipBusy || !downloadableDocuments.length) return;
    setZipBusy(true);
    setZipError("");
    try {
      if (format === "docx" && session?.projectId) await downloadProjectWordArchive(session.projectId, session.title || "Project");
      else await downloadMarkdownZip(session?.title || "Project", downloadableDocuments);
    } catch {
      setZipError("Could not prepare the document ZIP. Please try again.");
    } finally {
      setZipBusy(false);
    }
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
              onClick={() => void handleDownloadAll()}
              disabled={zipBusy || downloadableDocuments.length === 0}
            >
              <DownloadCloud size={14} />
              <span>{zipBusy ? "Preparing ZIP…" : "Markdown ZIP"}</span>
            </button>
            <button type="button" className={styles.downloadAllBtn} onClick={() => void handleDownloadAll("docx")} disabled={zipBusy || downloadableDocuments.length === 0}>
              <span>Word ZIP</span>
            </button>
            {completed && session?.projectId && (
              <Link href={`/dashboard/projects/${session.projectId}`} className={styles.workspaceBtn}>
                <ArrowUpRight size={14} />
                <span>Open Workspace</span>
              </Link>
            )}
          </div>
        </div>

        {zipError && <p role="alert">{zipError}</p>}

        <div className={styles.docsGrid}>
          {documents.map((doc) => (
            <DocCard key={doc.id} doc={doc} onOpen={onOpenDocument} />
          ))}
        </div>
      </div>

      <MatchedDomains domains={domains} />

      {!completed && (
        <p className={styles.liveHint}>{Math.round(progress)}% complete</p>
      )}
    </div>
  );
}
