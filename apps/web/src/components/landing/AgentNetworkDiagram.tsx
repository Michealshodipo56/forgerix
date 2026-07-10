"use client";

import styles from "./sections.module.css";

const agents = [
  { angle: 0 },
  { angle: 33 },
  { angle: 66 },
  { angle: 99 },
  { angle: 132 },
  { angle: 165 },
  { angle: 198 },
  { angle: 231 },
  { angle: 264 },
  { angle: 297 },
  { angle: 330 },
];

const cx = 200;
const cy = 200;
const orbitR = 120;

function polar(angle: number, r: number) {
  const rad = (angle * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad - Math.PI / 2), y: cy + r * Math.sin(rad - Math.PI / 2) };
}

export function AgentNetworkDiagram() {
  return (
    <svg
      className={styles.diagramSvg}
      viewBox="0 0 400 400"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      {agents.map((a, i) => {
        const p = polar(a.angle, orbitR);
        return (
          <line
            key={`line-${i}`}
            x1={cx}
            y1={cy}
            x2={p.x}
            y2={p.y}
            stroke="rgba(10,10,10,0.1)"
            strokeWidth="1"
            strokeDasharray="4 6"
          />
        );
      })}
      <circle
        cx={cx}
        cy={cy}
        r="44"
        fill="#0a0a0a"
        stroke="rgba(255,255,255,0.2)"
        strokeWidth="1.5"
      />
      <text
        x={cx}
        y={cy + 5}
        textAnchor="middle"
        fill="#fff"
        fontSize="11"
        fontWeight="700"
        fontFamily="var(--font-heading)"
        letterSpacing="0.08em"
      >
        CORE
      </text>
      {agents.map((a, i) => {
        const p = polar(a.angle, orbitR);
        return (
          <circle
            key={`node-${i}`}
            cx={p.x}
            cy={p.y}
            r="14"
            fill="rgba(255,255,255,0.9)"
            stroke="rgba(10,10,10,0.12)"
            strokeWidth="1.5"
          />
        );
      })}
    </svg>
  );
}
