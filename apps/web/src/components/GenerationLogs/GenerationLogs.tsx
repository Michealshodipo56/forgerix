"use client";

import { useEffect, useState, useCallback } from "react";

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
  statusCounts: Record<string, number>;
  totalDuration: number;
  averageDuration: number;
}

interface GenerationLogsProps {
  jobId: string;
  autoRefresh?: boolean;
  refreshInterval?: number;
}

export default function GenerationLogs({
  jobId,
  autoRefresh = true,
  refreshInterval = 2000,
}: GenerationLogsProps) {
  const [logs, setLogs] = useState<AgentLog[]>([]);
  const [statistics, setStatistics] = useState<LogStatistics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchLogs = useCallback(async () => {
    try {
      const apiUrl = getApiOrigin();
      const token = await getBearerToken();
      const response = await fetch(`${apiUrl}/api/v1/generation/${jobId}/logs`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });

      if (!response.ok) {
        throw new Error("Failed to fetch logs");
      }

      const data = await response.json() as { 
        data: { 
          logs: AgentLog[]; 
          statistics: LogStatistics; 
        }; 
      };
      setLogs(data.data.logs);
      setStatistics(data.data.statistics);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to fetch logs");
    } finally {
      setLoading(false);
    }
  }, [jobId]);

  useEffect(() => {
    const loadLogs = async () => {
      await fetchLogs();
    };

    void loadLogs();

    if (autoRefresh) {
      const interval = setInterval(() => {
        void fetchLogs();
      }, refreshInterval);
      return () => clearInterval(interval);
    }
  }, [jobId, autoRefresh, refreshInterval, fetchLogs]);

  const formatDuration = (ms: number | null) => {
    if (ms === null) return "N/A";
    const seconds = Math.floor(ms / 1000);
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return minutes > 0 ? `${minutes}m ${remainingSeconds}s` : `${seconds}s`;
  };

  const formatTimestamp = (timestamp?: string) => {
    if (!timestamp) return "N/A";
    return new Date(timestamp).toLocaleTimeString();
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case "completed":
        return styles.statusCompleted;
      case "failed":
        return styles.statusFailed;
      case "running":
      case "generating":
      case "validating":
        return styles.statusRunning;
      default:
        return styles.statusWaiting;
    }
  };

  if (loading) {
    return <div className={styles.loading}>Loading logs...</div>;
  }

  if (error) {
    return <div className={styles.error}>Error: {error}</div>;
  }

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h3>Execution Logs</h3>
        <button 
          onClick={() => { void fetchLogs(); }} 
          className={styles.refreshButton}
        >
          Refresh
        </button>
      </div>

      {statistics && (
        <div className={styles.statistics}>
          <div className={styles.statCard}>
            <div className={styles.statValue}>{statistics.totalExecutions}</div>
            <div className={styles.statLabel}>Total Executions</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statValue}>{statistics.totalTokens.toLocaleString()}</div>
            <div className={styles.statLabel}>Total Tokens</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statValue}>{statistics.totalRetries}</div>
            <div className={styles.statLabel}>Total Retries</div>
          </div>
          <div className={styles.statCard}>
            <div className={styles.statValue}>{formatDuration(statistics.averageDuration)}</div>
            <div className={styles.statLabel}>Avg Duration</div>
          </div>
        </div>
      )}

      <div className={styles.logsContainer}>
        {logs.length === 0 ? (
          <div className={styles.emptyState}>No logs available yet</div>
        ) : (
          logs.map((log) => (
            <div key={log.id} className={styles.logItem}>
              <div className={styles.logHeader}>
                <div className={styles.logTitle}>
                  <span className={styles.agentName}>{log.agentName}</span>
                  <span className={`${styles.statusBadge} ${getStatusBadgeClass(log.status)}`}>
                    {log.status}
                  </span>
                </div>
                <div className={styles.logMeta}>
                  <span>{log.aiProvider}</span>
                  {log.aiModel && <span>• {log.aiModel}</span>}
                </div>
              </div>

              <div className={styles.logDetails}>
                <div className={styles.logDetail}>
                  <span className={styles.detailLabel}>Tokens:</span>
                  <span className={styles.detailValue}>{log.tokensUsed.toLocaleString()}</span>
                </div>
                <div className={styles.logDetail}>
                  <span className={styles.detailLabel}>Duration:</span>
                  <span className={styles.detailValue}>{formatDuration(log.duration)}</span>
                </div>
                <div className={styles.logDetail}>
                  <span className={styles.detailLabel}>Started:</span>
                  <span className={styles.detailValue}>{formatTimestamp(log.startedAt)}</span>
                </div>
                <div className={styles.logDetail}>
                  <span className={styles.detailLabel}>Completed:</span>
                  <span className={styles.detailValue}>{formatTimestamp(log.completedAt)}</span>
                </div>
                {log.retryCount > 0 && (
                  <div className={styles.logDetail}>
                    <span className={styles.detailLabel}>Retries:</span>
                    <span className={`${styles.detailValue} ${styles.retryCount}`}>
                      {log.retryCount}
                    </span>
                  </div>
                )}
              </div>

              {log.errorMessage && (
                <div className={styles.errorMessage}>
                  <strong>Error:</strong> {log.errorMessage}
                </div>
              )}

              {log.validationErrors && log.validationErrors.length > 0 && (
                <div className={styles.validationErrors}>
                  <strong>Validation Errors:</strong>
                  <ul>
                    {log.validationErrors.map((err, idx) => (
                      <li key={idx}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
