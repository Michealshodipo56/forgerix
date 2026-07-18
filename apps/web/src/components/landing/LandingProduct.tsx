"use client";

import { ArrowRight, Check, Loader2 } from "lucide-react";
import Link from "next/link";

import { Counter } from "./Counter";
import { Reveal } from "./Reveal";
import { WorkflowDiagram } from "./WorkflowDiagram";
import styles from "./sections.module.css";

type StageStatus = "done" | "active" | "pending";

const stages: {
  title: string;
  status: StageStatus;
  detail: string;
}[] = [
  {
    title: "Describe",
    status: "done",
    detail: "Idea captured",
  },
  {
    title: "Analyze",
    status: "done",
    detail: "Feasibility mapped",
  },
  {
    title: "Generate",
    status: "active",
    detail: "7 docs in progress",
  },
  {
    title: "Validate",
    status: "pending",
    detail: "Queued",
  },
  {
    title: "Ship",
    status: "pending",
    detail: "Queued",
  },
];

const metrics = [
  { value: "11", label: "AI agents" },
  { value: "10+", label: "Doc types" },
  { value: "~5", label: "Minutes" },
];

function stageClass(status: StageStatus) {
  if (status === "done") return styles.flowStageDone;
  if (status === "active") return styles.flowStageActive;
  return styles.flowStagePending;
}

function connectorClass(nextStatus: StageStatus) {
  if (nextStatus === "pending") return styles.flowConnectorPending;
  return styles.flowConnectorSolid;
}

export function LandingProduct() {
  return (
    <section id="product" className={styles.section}>
      <div className={`${styles.glow} ${styles.glowRight}`} aria-hidden />

      <div className={styles.split}>
        <Reveal variant="left" className={styles.copy}>
          <span className={styles.index}>◇ 01 — Workflow</span>
          <span className={styles.eyebrow}>How it works</span>
          <h2 className={styles.title}>
            Idea to <span className={styles.titleAccent}>production</span>
          </h2>
          <p className={styles.lead}>
            One description in. A complete, validated blueprint out. Five
            automated stages — ready before your coffee cools.
          </p>
        </Reveal>

        <Reveal variant="right" delay={100} className={styles.visual}>
          <div className={styles.diagramPanel}>
            <WorkflowDiagram />
          </div>
        </Reveal>
      </div>

      <Reveal delay={80}>
        <ol className={styles.flowPipeline} aria-label="Generation pipeline">
          {stages.map((stage, i) => (
            <li
              key={stage.title}
              className={`${styles.flowStage} ${stageClass(stage.status)}`}
            >
              <span className={styles.flowNode} aria-hidden>
                {stage.status === "done" && (
                  <Check size={16} strokeWidth={2.5} />
                )}
                {stage.status === "active" && (
                  <Loader2
                    size={18}
                    strokeWidth={2.25}
                    className={styles.flowSpinner}
                  />
                )}
                {stage.status === "pending" && (
                  <span className={styles.flowPendingDot} />
                )}
              </span>
              <span className={styles.flowLabel}>{stage.title}</span>
              <span className={styles.flowDetail}>{stage.detail}</span>
              {i < stages.length - 1 && (
                <span
                  className={`${styles.flowConnector} ${connectorClass(
                    stages[i + 1].status,
                  )}`}
                  aria-hidden
                />
              )}
            </li>
          ))}
        </ol>
      </Reveal>

      <Reveal delay={120}>
        <div className={styles.metrics}>
          {metrics.map((m) => (
            <div key={m.label}>
              <div className={styles.metricValue}>
                <Counter value={m.value} />
              </div>
              <div className={styles.metricLabel}>{m.label}</div>
            </div>
          ))}
          <Link href="/register" className={styles.metricCta}>
            Start free <ArrowRight size={14} />
          </Link>
        </div>
      </Reveal>
    </section>
  );
}
