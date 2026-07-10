"use client";

import styles from "./sections.module.css";

const nodes = [
  { cx: 48, cy: 52, active: false },
  { cx: 148, cy: 118, active: false },
  { cx: 248, cy: 68, active: true },
  { cx: 348, cy: 138, active: false },
  { cx: 392, cy: 58, active: false },
];

export function WorkflowDiagram() {
  return (
    <svg
      className={styles.diagramSvg}
      viewBox="0 0 440 200"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path
        d="M 48 52 L 148 118 L 248 68 L 348 138 L 392 58"
        stroke="rgba(10,10,10,0.2)"
        strokeWidth="1.5"
        strokeDasharray="6 8"
        strokeLinecap="round"
        className={styles.workflowPath}
      />
      {nodes.map((node, i) => (
        <g key={i}>
          <circle
            cx={node.cx}
            cy={node.cy}
            r={node.active ? 22 : 16}
            fill={node.active ? "#0a0a0a" : "rgba(255,255,255,0.85)"}
            stroke={node.active ? "#0a0a0a" : "rgba(10,10,10,0.12)"}
            strokeWidth="1.5"
          />
          {node.active && (
            <text
              x={node.cx}
              y={node.cy + 4}
              textAnchor="middle"
              fill="#fff"
              fontSize="8"
              fontFamily="var(--font-mono)"
              letterSpacing="0.1em"
            >
              AI
            </text>
          )}
        </g>
      ))}
    </svg>
  );
}
