"use client";

import {
  MessageSquareText,
  ScanSearch,
  Layers,
  ShieldCheck,
  Rocket,
  Sparkles,
} from "lucide-react";

import styles from "./sections.module.css";

const steps = [
  { icon: MessageSquareText, label: "Describe" },
  { icon: ScanSearch, label: "Analyze" },
  { icon: Layers, label: "Generate", active: true },
  { icon: ShieldCheck, label: "Validate" },
  { icon: Rocket, label: "Ship" },
];

export function WorkflowDiagram() {
  return (
    <div className={styles.workflowDiagram}>
      <div className={styles.workflowRow}>
        <span className={styles.workflowLine} aria-hidden />
        {steps.map((step, i) => (
          <div
            key={step.label}
            className={styles.workflowNode}
            style={{ animationDelay: `${0.12 + i * 0.1}s` }}
          >
            <span
              className={`${styles.workflowIcon} ${
                step.active ? styles.workflowIconActive : ""
              }`}
            >
              <step.icon size={18} strokeWidth={1.75} />
              {step.active && (
                <span className={styles.workflowPulse} aria-hidden />
              )}
            </span>
            <span className={styles.workflowLabel}>{step.label}</span>
          </div>
        ))}
      </div>

      <span className={styles.workflowBadge}>
        <Sparkles size={11} strokeWidth={2} />
        AI-orchestrated
      </span>
    </div>
  );
}
