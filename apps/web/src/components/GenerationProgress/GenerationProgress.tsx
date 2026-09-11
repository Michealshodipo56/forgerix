"use client";

import { useEffect, useState } from "react";

import { getApiOrigin } from "@/lib/api/base-url";
import { getBearerToken } from "@/lib/api/client";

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

export type JobStatus = "queued" | "running" | "completed" | "failed" | "cancelled";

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

interface AgentInfo {
  type: AgentType;
  name: string;
  status: "waiting" | "completed" | "failed" | "running";
}

const AGENT_NAMES: Record<AgentType, string> = {
  analyzer: "Project Analysis",
  business_analysis: "Business Analysis",
  prd: "Product Requirements",
  user_stories: "User Stories",
  architecture: "System Architecture",
  database: "Database Design",
  backend: "Backend Architecture",
  frontend: "Frontend Architecture",
  api: "API Specification",
  security: "Security Architecture",
  roadmap: "Implementation Roadmap",
  prompt_generator: "AI Prompts",
  validation: "Final Validation",
};

const AGENTS_ORDER: AgentType[] = [
  "analyzer",
  "business_analysis",
  "prd",
  "user_stories",
  "architecture",
  "database",
  "backend",
  "frontend",
  "api",
  "security",
  "roadmap",
  "prompt_generator",
  "validation",
];

interface GenerationProgressProps {
  jobId: string;
  onComplete?: () => void;
  onError?: (error: string) => void;
  onProgress?: (update: ProgressUpdate) => void;
}

export default function GenerationProgress({
  jobId,
  onComplete,
  onError,
  onProgress,
}: GenerationProgressProps) {
  const [progress, setProgress] = useState<ProgressUpdate | null>(null);
  const [agents, setAgents] = useState<AgentInfo[]>([]);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Initialize agents
    const initialAgents: AgentInfo[] = AGENTS_ORDER.map((type) => ({
      type,
      name: AGENT_NAMES[type],
      status: "waiting",
    }));
    setAgents(initialAgents);

    let eventSource: EventSource | null = null;
    let cancelled = false;

    void (async () => {
      // EventSource can't send custom headers, so the access token travels
      // as a query param here and is verified server-side against it.
      const token = await getBearerToken();
      if (cancelled || !token) return;

      const apiUrl = getApiOrigin();
      eventSource = new EventSource(
        `${apiUrl}/api/v1/generation/${jobId}/progress?token=${encodeURIComponent(token)}`,
      );

      eventSource.onopen = () => {
        setIsConnected(true);
      };

      eventSource.onmessage = (event) => {
        try {
          const update = JSON.parse(event.data) as ProgressUpdate;
          setProgress(update);
          onProgress?.(update);

          // Update agent statuses
          const updatedAgents = initialAgents.map((agent) => {
            if (update.completedAgents.includes(agent.type)) {
              return { ...agent, status: "completed" as const };
            }
            if (update.failedAgents.includes(agent.type)) {
              return { ...agent, status: "failed" as const };
            }
            if (update.currentAgent === agent.type) {
              return { ...agent, status: "running" as const };
            }
            return agent;
          });
          setAgents(updatedAgents);

          // Handle completion
          if (update.status === "completed" && onComplete) {
            onComplete();
          }

          // Handle error
          if (update.status === "failed" && update.error && onError) {
            onError(update.error);
          }
        } catch (error) {
          console.error("Error parsing SSE message:", error);
        }
      };

      eventSource.onerror = (error) => {
        console.error("SSE error:", error);
        setIsConnected(false);
        eventSource?.close();
      };
    })();

    // Cleanup
    return () => {
      cancelled = true;
      eventSource?.close();
      setIsConnected(false);
    };
  }, [jobId, onComplete, onError, onProgress]);

  const getStatusIcon = (status: AgentInfo["status"]) => {
    switch (status) {
      case "completed":
        return "✓";
      case "failed":
        return "✗";
      case "running":
        return "⏳";
      default:
        return "";
    }
  };

  const getStatusClass = (status: AgentInfo["status"]) => {
    switch (status) {
      case "completed":
        return styles.completed;
      case "failed":
        return styles.failed;
      case "running":
        return styles.running;
      default:
        return styles.waiting;
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h2>Generation Progress</h2>
        <div className={styles.connectionStatus}>
          {isConnected ? (
            <span className={styles.connected}>● Connected</span>
          ) : (
            <span className={styles.disconnected}>● Disconnected</span>
          )}
        </div>
      </div>

      {progress && (
        <div className={styles.progressBar}>
          <div className={styles.progressFill} style={{ width: `${progress.progress}%` }}>
            <span className={styles.progressText}>{progress.progress}%</span>
          </div>
        </div>
      )}

      {progress?.message && (
        <div className={styles.message}>{progress.message}</div>
      )}

      {progress?.error && (
        <div className={styles.error}>
          <strong>Error:</strong> {progress.error}
        </div>
      )}

      <div className={styles.agentsList}>
        {agents.map((agent) => (
          <div key={agent.type} className={`${styles.agentItem} ${getStatusClass(agent.status)}`}>
            <div className={styles.agentIcon}>{getStatusIcon(agent.status)}</div>
            <div className={styles.agentName}>{agent.name}</div>
            <div className={styles.agentStatus}>{agent.status}</div>
          </div>
        ))}
      </div>

      {progress && (
        <div className={styles.stats}>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Status:</span>
            <span className={styles.statValue}>{progress.status}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Tokens Used:</span>
            <span className={styles.statValue}>{progress.totalTokens.toLocaleString()}</span>
          </div>
          <div className={styles.stat}>
            <span className={styles.statLabel}>Completed:</span>
            <span className={styles.statValue}>{progress.completedAgents.length} / {AGENTS_ORDER.length}</span>
          </div>
        </div>
      )}
    </div>
  );
}
