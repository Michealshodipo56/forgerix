"use client";

import {
  Briefcase,
  FileText,
  Network,
  Database,
  LayoutPanelLeft,
  Server,
  Webhook,
  ShieldCheck,
  Gauge,
  FlaskConical,
  Workflow,
} from "lucide-react";

import styles from "./sections.module.css";
import { useInViewReady } from "./useInViewReady";

const agents = [
  { icon: Briefcase, name: "Business", status: "idle" as const },
  { icon: FileText, name: "PRD", status: "done" as const },
  { icon: Network, name: "Architecture", status: "done" as const },
  { icon: Database, name: "Database", status: "active" as const },
  { icon: LayoutPanelLeft, name: "Frontend", status: "idle" as const },
  { icon: Server, name: "Backend", status: "idle" as const },
  { icon: Webhook, name: "API", status: "idle" as const },
  { icon: ShieldCheck, name: "Security", status: "idle" as const },
  { icon: Gauge, name: "Scale", status: "idle" as const },
  { icon: FlaskConical, name: "Testing", status: "idle" as const },
  { icon: Workflow, name: "DevOps", status: "idle" as const },
];

export function AgentNetworkDiagram() {
  const { ref, ready } = useInViewReady<HTMLDivElement>();

  return (
    <div
      ref={ref}
      className={`${styles.diagramScreen} ${ready ? styles.diagramReady : ""}`}
    >
      <div className={styles.diagramChrome}>
        <div className={styles.diagramDots}>
          <span />
          <span />
          <span />
        </div>
        <span className={styles.diagramChromeTitle}>Agent orchestration</span>
        <span className={styles.diagramChromeStatus}>11 active</span>
      </div>

      <div className={styles.diagramScreenBody}>
        <div className={styles.agentOrchestrator}>
          <div className={styles.agentOrchestratorCore}>
            <span className={styles.agentOrchestratorLabel}>Forge Core</span>
            <span className={styles.agentOrchestratorSub}>
              Routing tasks · validating handoffs
            </span>
          </div>
        </div>

        <div className={styles.agentCardGrid}>
          {agents.map((agent, i) => (
            <div
              key={agent.name}
              className={[
                styles.agentOrchestratorCard,
                agent.status === "done" && styles.agentOrchestratorCardDone,
                agent.status === "active" && styles.agentOrchestratorCardActive,
                agent.status === "idle" && styles.agentOrchestratorCardIdle,
              ]
                .filter(Boolean)
                .join(" ")}
              style={{ animationDelay: `${0.06 + i * 0.04}s` }}
            >
              <span className={styles.agentOrchestratorIcon}>
                <agent.icon size={14} strokeWidth={1.75} />
              </span>
              <span className={styles.agentOrchestratorName}>{agent.name}</span>
              <span className={styles.agentOrchestratorDot} aria-hidden />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
