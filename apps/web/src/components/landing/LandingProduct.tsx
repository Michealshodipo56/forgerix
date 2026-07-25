"use client";

import { Check, Loader2 } from "lucide-react";

import { Reveal } from "./Reveal";
import styles from "./sections.module.css";
import { WorkflowDiagram } from "./WorkflowDiagram";

type StageStatus = "done" | "active" | "pending";

const stages: {
  title: string;
  status: StageStatus;
  detail: string;
  blurb: string;
}[] = [
  {
    title: "Describe",
    status: "done",
    detail: "Idea captured",
    blurb: "Paste your idea in plain language — goals, users, constraints.",
  },
  {
    title: "Analyze",
    status: "done",
    detail: "Feasibility mapped",
    blurb: "Agents map risks, scope, and technical requirements.",
  },
  {
    title: "Generate",
    status: "active",
    detail: "Docs in progress",
    blurb: "PRD, architecture, schemas, and APIs built in parallel.",
  },
  {
    title: "Validate",
    status: "pending",
    detail: "Queued",
    blurb: "Cross-checks keep every layer consistent before you ship.",
  },
  {
    title: "Ship",
    status: "pending",
    detail: "Queued",
    blurb: "Export blueprints and Cursor-ready prompts to start building.",
  },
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
    <section id="product" className={`${styles.section} ${styles.saasSection}`}>
      <div className={styles.saasLayout}>
        <Reveal variant="left" className={styles.saasCopy}>
          <span className={styles.index}>◇ 01 — Workflow</span>
          <span className={styles.eyebrow}>How it works</span>
          <h2 className={styles.saasTitle}>
            Idea to <span className={styles.titleAccent}>production</span>
          </h2>
          <p className={styles.saasLead}>
            Type your product idea once. PromptForge runs a five-stage pipeline
            and returns a full planning pack — not a chat dump.
          </p>

          <ul className={styles.pointList}>
            {stages.map((stage) => (
              <li key={stage.title} className={styles.pointItem}>
                <span
                  className={`${styles.pointStatus} ${
                    stage.status === "done"
                      ? styles.pointDone
                      : stage.status === "active"
                        ? styles.pointActive
                        : styles.pointPending
                  }`}
                  aria-hidden
                />
                <div>
                  <strong>{stage.title}</strong>
                  <span>{stage.blurb}</span>
                </div>
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal variant="right" delay={80} className={styles.saasVisual}>
          <div className={styles.appFrame}>
            <div className={styles.appFrameBody}>
              <WorkflowDiagram />
            </div>
            <ol className={styles.flowPipeline} aria-label="Generation pipeline">
              {stages.map((stage, i) => (
                <li
                  key={stage.title}
                  className={`${styles.flowStage} ${stageClass(stage.status)}`}
                >
                  <span className={styles.flowNode} aria-hidden>
                    {stage.status === "done" && (
                      <Check size={14} strokeWidth={2.5} />
                    )}
                    {stage.status === "active" && (
                      <Loader2
                        size={16}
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
          </div>
        </Reveal>
      </div>
    </section>
  );
}
