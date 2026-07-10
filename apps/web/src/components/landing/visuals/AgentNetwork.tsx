"use client";

import styles from "../landing.module.css";

const agents = [
  { label: "PRD", angle: 0 },
  { label: "ARCH", angle: 36 },
  { label: "DB", angle: 72 },
  { label: "API", angle: 108 },
  { label: "FE", angle: 144 },
  { label: "BE", angle: 180 },
  { label: "SEC", angle: 216 },
  { label: "OPS", angle: 252 },
  { label: "TEST", angle: 288 },
  { label: "AI", angle: 324 },
];

const RADIUS = 130;
const CX = 200;
const CY = 200;

function polar(angle: number, r: number) {
  const rad = ((angle - 90) * Math.PI) / 180;
  return { x: CX + r * Math.cos(rad), y: CY + r * Math.sin(rad) };
}

export function AgentNetwork() {
  return (
    <div className={styles.networkStage} aria-hidden>
      <div className={styles.networkGlow} />
      <svg
        className={styles.networkSvg}
        viewBox="0 0 400 400"
        fill="none"
      >
        <circle
          className={styles.networkRing}
          cx={CX}
          cy={CY}
          r={RADIUS}
        />

        {agents.map((agent) => {
          const pos = polar(agent.angle, RADIUS);
          return (
            <line
              key={agent.label}
              className={styles.networkLine}
              x1={CX}
              y1={CY}
              x2={pos.x}
              y2={pos.y}
            />
          );
        })}

        <circle className={styles.networkHub} cx={CX} cy={CY} r="32" />
        <text
          className={styles.networkHubLabel}
          x={CX}
          y={CY}
          textAnchor="middle"
          dy="3"
        >
          CORE
        </text>

        {agents.map((agent, i) => {
          const pos = polar(agent.angle, RADIUS);
          return (
            <g key={agent.label}>
              <circle
                className={styles.networkNode}
                cx={pos.x}
                cy={pos.y}
                r="18"
                style={{ animationDelay: `${i * 0.4}s` }}
              />
              <text
                className={styles.networkNodeLabel}
                x={pos.x}
                y={pos.y}
                textAnchor="middle"
                dy="3"
              >
                {agent.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}
