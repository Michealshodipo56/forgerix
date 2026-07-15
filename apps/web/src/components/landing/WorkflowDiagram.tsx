"use client";

import {
  MessageSquareText,
  ScanSearch,
  Layers,
  ShieldCheck,
  Rocket,
  CheckCircle2,
  Loader2,
} from "lucide-react";

import styles from "./sections.module.css";
import { useInViewReady } from "./useInViewReady";

const pipeline = [
  {
    icon: MessageSquareText,
    label: "Describe",
    status: "done" as const,
    detail: "Idea captured",
  },
  {
    icon: ScanSearch,
    label: "Analyze",
    status: "done" as const,
    detail: "Feasibility mapped",
  },
  {
    icon: Layers,
    label: "Generate",
    status: "active" as const,
    detail: "7 docs in progress",
  },
  {
    icon: ShieldCheck,
    label: "Validate",
    status: "pending" as const,
    detail: "Cross-layer checks",
  },
  {
    icon: Rocket,
    label: "Ship",
    status: "pending" as const,
    detail: "Export to Cursor",
  },
];

const outputs = [
  { name: "PRD", done: true },
  { name: "Architecture", done: true },
  { name: "Database schema", done: true },
  { name: "API spec", done: false },
  { name: "Cursor prompts", done: false },
];

export function WorkflowDiagram() {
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
        <span className={styles.diagramChromeTitle}>Generation pipeline</span>
        <span className={styles.diagramChromeStatus}>Running</span>
      </div>

      <div className={styles.diagramScreenBody}>
        <div className={styles.pipelineInput}>
          <span className={styles.pipelineInputLabel}>Project brief</span>
          <p>
            AI-powered e-commerce platform with Stripe checkout, catalog
            management, and recommendation engine.
          </p>
        </div>

        <div className={styles.pipelineTrack}>
          {pipeline.map((step, i) => (
            <div
              key={step.label}
              className={[
                styles.pipelineStep,
                step.status === "done" && styles.pipelineStepDone,
                step.status === "active" && styles.pipelineStepActive,
                step.status === "pending" && styles.pipelineStepPending,
              ]
                .filter(Boolean)
                .join(" ")}
              style={{ animationDelay: `${0.08 + i * 0.07}s` }}
            >
              <span className={styles.pipelineStepIcon}>
                {step.status === "active" ? (
                  <Loader2 size={14} className={styles.pipelineSpinner} />
                ) : step.status === "done" ? (
                  <CheckCircle2 size={14} />
                ) : (
                  <step.icon size={14} strokeWidth={1.75} />
                )}
              </span>
              <div className={styles.pipelineStepText}>
                <span className={styles.pipelineStepLabel}>{step.label}</span>
                <span className={styles.pipelineStepDetail}>{step.detail}</span>
              </div>
            </div>
          ))}
        </div>

        <div className={styles.pipelineOutputs}>
          <span className={styles.pipelineOutputsLabel}>Artifacts</span>
          <div className={styles.pipelineOutputChips}>
            {outputs.map((doc) => (
              <span
                key={doc.name}
                className={`${styles.pipelineOutputChip} ${doc.done ? styles.pipelineOutputChipDone : ""}`}
              >
                {doc.done && <CheckCircle2 size={10} />}
                {doc.name}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
