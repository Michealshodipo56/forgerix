"use client";

import styles from "../landing.module.css";

const nodes = [
  { id: "idea", label: "IDEA", x: 48, y: 200 },
  { id: "analyze", label: "ANALYZE", x: 148, y: 120 },
  { id: "agents", label: "11 AGENTS", x: 300, y: 200, accent: true },
  { id: "blueprint", label: "BLUEPRINT", x: 452, y: 120 },
  { id: "ship", label: "SHIP", x: 552, y: 200 },
];

export function WorkflowBlueprint() {
  return (
    <div className={styles.blueprintStage} aria-hidden>
      <div className={styles.blueprintGlow} />
      <svg
        className={styles.blueprintSvg}
        viewBox="0 0 600 400"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <linearGradient id="bp-line" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="rgba(91,66,243,0.15)" />
            <stop offset="50%" stopColor="rgba(91,66,243,0.45)" />
            <stop offset="100%" stopColor="rgba(91,66,243,0.15)" />
          </linearGradient>
        </defs>

        <path
          className={styles.bpPath}
          d="M 48 200 C 90 200, 110 120, 148 120"
          stroke="url(#bp-line)"
          strokeWidth="1"
        />
        <path
          className={styles.bpPath}
          d="M 148 120 C 210 120, 240 200, 300 200"
          stroke="url(#bp-line)"
          strokeWidth="1"
        />
        <path
          className={styles.bpPath}
          d="M 300 200 C 360 200, 390 120, 452 120"
          stroke="url(#bp-line)"
          strokeWidth="1"
        />
        <path
          className={styles.bpPath}
          d="M 452 120 C 490 120, 510 200, 552 200"
          stroke="url(#bp-line)"
          strokeWidth="1"
        />

        <path
          className={styles.bpPathFlow}
          d="M 48 200 C 90 200, 110 120, 148 120 C 210 120, 240 200, 300 200 C 360 200, 390 120, 452 120 C 490 120, 510 200, 552 200"
          stroke="rgba(91,66,243,0.6)"
          strokeWidth="1.5"
          strokeDasharray="8 12"
        />

        {nodes.map((node) => (
          <g key={node.id} transform={`translate(${node.x}, ${node.y})`}>
            <circle
              className={node.accent ? styles.bpNodeAccent : styles.bpNode}
              r={node.accent ? 28 : 22}
            />
            <text
              className={styles.bpNodeLabel}
              textAnchor="middle"
              dy="4"
            >
              {node.label}
            </text>
          </g>
        ))}

        <circle className={styles.bpGridDot} cx="300" cy="320" r="1.5" />
        <circle className={styles.bpGridDot} cx="120" cy="300" r="1" />
        <circle className={styles.bpGridDot} cx="480" cy="300" r="1" />
      </svg>

      <span className={`${styles.floatLabel} ${styles.floatLabel1}`}>
        INPUT
      </span>
      <span className={`${styles.floatLabel} ${styles.floatLabel2}`}>
        PARALLEL GEN
      </span>
      <span className={`${styles.floatLabel} ${styles.floatLabel3}`}>
        VALIDATED OUTPUT
      </span>
    </div>
  );
}
