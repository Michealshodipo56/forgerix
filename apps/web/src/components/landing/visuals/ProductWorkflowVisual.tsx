"use client";

import styles from "../landing.module.css";

const nodes = [
  { id: "idea", label: "IDEA", x: 80, y: 200 },
  { id: "analyze", label: "ANALYZE", x: 240, y: 120 },
  { id: "agents", label: "11 AGENTS", x: 420, y: 200, accent: true },
  { id: "docs", label: "BLUEPRINTS", x: 600, y: 100 },
  { id: "ship", label: "SHIP", x: 760, y: 200 },
];

const paths = [
  "M 80 200 C 140 160, 180 140, 240 120",
  "M 240 120 C 300 150, 360 180, 420 200",
  "M 420 200 C 480 160, 540 120, 600 100",
  "M 600 100 C 660 140, 720 180, 760 200",
];

export function ProductWorkflowVisual() {
  return (
    <div className={styles.productVisual} aria-hidden>
      <svg viewBox="0 0 840 320" className={styles.productSvg}>
        <defs>
          <linearGradient id="flowGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#5B42F3" stopOpacity="0.15" />
            <stop offset="50%" stopColor="#6C5CE7" stopOpacity="0.4" />
            <stop offset="100%" stopColor="#5B42F3" stopOpacity="0.15" />
          </linearGradient>
          <filter id="nodeGlow">
            <feGaussianBlur stdDeviation="3" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {paths.map((d, i) => (
          <path
            key={d}
            d={d}
            fill="none"
            stroke="url(#flowGrad)"
            strokeWidth="1.5"
            className={styles.flowPath}
            style={{ animationDelay: `${i * 0.8}s` }}
          />
        ))}

        {nodes.map((node, i) => (
          <g key={node.id} filter={node.accent ? "url(#nodeGlow)" : undefined}>
            <circle
              cx={node.x}
              cy={node.y}
              r={node.accent ? 28 : 22}
              className={`${styles.flowNode} ${node.accent ? styles.flowNodeAccent : ""}`}
              style={{ animationDelay: `${i * 0.5}s` }}
            />
            <text
              x={node.x}
              y={node.y + 4}
              textAnchor="middle"
              className={styles.flowNodeLabel}
            >
              {node.label}
            </text>
          </g>
        ))}

        <rect x="60" y="260" width="120" height="36" rx="8" className={styles.flowChip} />
        <text x="120" y="282" textAnchor="middle" className={styles.flowChipText}>
          INPUT
        </text>
        <rect x="680" y="260" width="120" height="36" rx="8" className={styles.flowChip} />
        <text x="740" y="282" textAnchor="middle" className={styles.flowChipText}>
          PRODUCTION
        </text>
      </svg>

      <span className={`${styles.floatLabel} ${styles.flProduct1}`}>PRD</span>
      <span className={`${styles.floatLabel} ${styles.flProduct2}`}>ARCHITECTURE</span>
      <span className={`${styles.floatLabel} ${styles.flProduct3}`}>API SPEC</span>
      <span className={`${styles.floatLabel} ${styles.flProduct4}`}>CURSOR PROMPTS</span>
    </div>
  );
}
