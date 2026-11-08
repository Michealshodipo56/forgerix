"use client";

import { Check, Cpu, Loader2, XCircle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { getApiOrigin } from "@/lib/api/base-url";
import { getBearerToken } from "@/lib/api/client";

import styles from "./GenerationLogs.module.css";

interface AgentLog {
  id: string;
  agent: string;
  agentName: string;
  status: string;
  aiProvider: string;
  aiModel?: string;
  tokensUsed: number;
  retryCount: number;
  errorMessage?: string;
  validationErrors?: string[];
  startedAt?: string;
  completedAt?: string;
  duration: number | null;
}

interface LogStatistics {
  totalExecutions: number;
  totalTokens: number;
  totalRetries: number;
  averageDuration: number;
}

interface JobStatus {
  status: string;
  progress: number;
  currentAgent?: string;
  totalTokens: number;
  message?: string;
  error?: string;
}

interface GenerationLogsProps {
  jobId: string;
  autoRefresh?: boolean;
  refreshInterval?: number;
}

const AGENT_NAMES: Record<string, string> = {
  analyzer: "Project Analysis",
  business_analysis: "Business Analysis",
  prd: "Product Requirements",
  user_stories: "User Stories",
  architecture: "System Architecture",
  database: "Database Design",
  backend: "Backend Architecture",
  frontend: "Frontend Architecture",
  api: "API Specification",
  security: "Security Review",
  scalability: "Scalability Analysis",
  testing: "Testing Strategy",
  devops: "DevOps Pipeline",
  roadmap: "Implementation Roadmap",
  prompt_generator: "AI Prompts",
  validation: "Final Validation",
};

function formatDuration(ms: number | null) {
  if (ms === null || Number.isNaN(ms)) return "—";
  const seconds = Math.max(0, Math.floor(ms / 1000));
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;
  return minutes > 0 ? `${minutes}m ${remaining}s` : `${seconds}s`;
}

function formatClock(timestamp?: string) {
  if (!timestamp) return "—";
  return new Date(timestamp).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function isActive(status: string) {
  return status === "running" || status === "generating" || status === "validating" || status === "queued";
}

export default function GenerationLogs({
  jobId,
  autoRefresh = true,
  refreshInterval = 2000,
}: GenerationLogsProps) {
  const [logs, setLogs] = useState<AgentLog[]>([]);
  const [statistics, setStatistics] = useState<LogStatistics | null>(null);
  const [job, setJob] = useState<JobStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const fetchLogs = useCallback(async () => {
    try {
      const apiUrl = getApiOrigin();
      const token = await getBearerToken();
      const headers = token ? { Authorization: `Bearer ${token}` } : undefined;
      const [logsRes, statusRes] = await Promise.all([
        fetch(`${apiUrl}/api/v1/generation/${jobId}/logs`, { headers }),
        fetch(`${apiUrl}/api/v1/generation/${jobId}/status`, { headers }),
      ]);

      if (!logsRes.ok) throw new Error("Failed to fetch generation status");

      const data = (await logsRes.json()) as {
        data: { logs: AgentLog[]; statistics: LogStatistics };
      };
      setLogs(data.data.logs);
      setStatistics(data.data.statistics);

      if (statusRes.ok) {
        const statusJson = (await statusRes.json()) as { data?: JobStatus };
        if (statusJson.data) setJob(statusJson.data);
      }
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch generation status");
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    void fetchLogs();
    if (!autoRefresh) return;
    const interval = setInterval(() => {
      void fetchLogs();
    }, refreshInterval);
    return () => clearInterval(interval);
  }, [jobId, autoRefresh, refreshInterval, fetchLogs]);

  const running = logs.some((log) => isActive(log.status)) || isActive(job?.status || "");

  useEffect(() => {
    if (!running) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [running]);

  if (loading) {
    return (
      <div className={styles.panel}>
        <div className={styles.loading}>
          <Loader2 size={16} className={styles.spin} />
          <span>Starting generation…</span>
        </div>
      </div>
    );
  }

  if (error) {
    return <div className={styles.error}>Couldn’t load this generation. {error}</div>;
  }

  const activeLog =
    logs.find((log) => isActive(log.status)) ||
    logs.find((log) => job?.currentAgent && log.agent === job.currentAgent) ||
    logs[logs.length - 1];

  const agentName =
    activeLog?.agentName ||
    (job?.currentAgent ? AGENT_NAMES[job.currentAgent] || job.currentAgent : "Document");
  const status = activeLog?.status || job?.status || "queued";
  const provider = activeLog?.aiProvider;
  const model = activeLog?.aiModel;
  const tokens = activeLog?.tokensUsed || statistics?.totalTokens || job?.totalTokens || 0;
  const retries = activeLog?.retryCount || statistics?.totalRetries || 0;

  const liveDuration = activeLog?.startedAt && !activeLog.completedAt
    ? now - new Date(activeLog.startedAt).getTime()
    : activeLog?.duration ?? null;

  const reportedProgress = job?.progress ?? 0;
  const progress = status === "completed"
    ? 100
    : status === "failed"
      ? reportedProgress
      : Math.max(reportedProgress, running ? 12 : 0);

  return (
    <div className={styles.panel}>
      <div className={styles.header}>
        <div className={styles.identity}>
          <p className={styles.kicker}>Generating</p>
          <h3>{agentName}</h3>
          <p className={styles.modelLine}>
            {provider ? <span>{provider}</span> : null}
            {model ? (
              <span className={styles.model}>
                <Cpu size={12} />
                {model.split("/").pop() || model}
              </span>
            ) : null}
          </p>
        </div>
        <span className={`${styles.badge} ${badgeClass(status)}`}>
          {isActive(status) ? <Loader2 size={12} className={styles.spin} /> : status === "failed" ? <XCircle size={12} /> : <Check size={12} />}
          {status}
        </span>
      </div>

      <div className={styles.progressBlock}>
        <div className={styles.progressMeta}>
          <span>{job?.message || (isActive(status) ? "Writing this document…" : "Generation update")}</span>
          <span>{Math.round(progress)}%</span>
        </div>
        <div className={styles.track}>
          <div className={`${styles.fill} ${running ? styles.fillLive : ""}`} style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className={styles.stats}>
        <Stat label="Tokens" value={tokens.toLocaleString()} />
        <Stat label="Duration" value={formatDuration(liveDuration)} />
        <Stat label="Started" value={formatClock(activeLog?.startedAt)} />
        <Stat label="Retries" value={String(retries)} />
      </div>

      <div className={styles.steps}>
        {logs.length === 0 ? (
          <p className={styles.empty}>Waiting for the agent to start…</p>
        ) : (
          logs.map((log) => (
            <article key={log.id} className={styles.step}>
              <div className={styles.stepMain}>
                <span className={`${styles.dot} ${dotClass(log.status)}`} />
                <div>
                  <div className={styles.stepTitle}>
                    <strong>{log.agentName}</strong>
                    <span className={`${styles.stepStatus} ${badgeClass(log.status)}`}>{log.status}</span>
                  </div>
                  <p className={styles.stepMeta}>
                    {[log.aiProvider, log.aiModel?.split("/").pop()].filter(Boolean).join(" · ") || "Model pending"}
                  </p>
                </div>
              </div>
              <div className={styles.stepFacts}>
                <span>{log.tokensUsed.toLocaleString()} tokens</span>
                <span>{formatDuration(log.duration)}</span>
                <span>{formatClock(log.startedAt)}</span>
              </div>
              {log.errorMessage && <p className={styles.stepError}>{log.errorMessage}</p>}
              {log.validationErrors && log.validationErrors.length > 0 && (
                <ul className={styles.validation}>
                  {log.validationErrors.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              )}
            </article>
          ))
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className={styles.stat}>
      <span className={styles.statValue}>{value}</span>
      <span className={styles.statLabel}>{label}</span>
    </div>
  );
}

function badgeClass(status: string) {
  if (status === "completed") return styles.completed;
  if (status === "failed") return styles.failed;
  if (isActive(status)) return styles.running;
  return styles.waiting;
}

function dotClass(status: string) {
  if (status === "completed") return styles.dotDone;
  if (status === "failed") return styles.dotFailed;
  if (isActive(status)) return styles.dotRunning;
  return styles.dotWaiting;
}
