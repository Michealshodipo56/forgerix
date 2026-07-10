"use client";

import { useState } from "react";

import styles from "../landing.module.css";

const agents = [
  { id: "ba", label: "BUSINESS", angle: 0 },
  { id: "prd", label: "PRD", angle: 33 },
  { id: "arch", label: "ARCHITECTURE", angle: 66 },
  { id: "db", label: "DATABASE", angle: 99 },
  { id: "api", label: "API", angle: 132 },
  { id: "fe", label: "FRONTEND", angle: 165 },
  { id: "be", label: "BACKEND", angle: 198 },
  { id: "sec", label: "SECURITY", angle: 231 },
  { id: "devops", label: "DEVOPS", angle: 264 },
  { id: "prompt", label: "PROMPTS", angle: 297 },
  { id: "docs", label: "DOCS", angle: 330 },
];

const RADIUS = 140;

export function AgentNetworkVisual() {
  const [active, setActive] = useState<string | null>(null);

  return (
    <div className={styles.agentVisual} aria-hidden>
      <svg viewBox="0 0 400 400" className={styles.agentSvg}>
        <circle cx="200" cy="200" r={RADIUS} className={styles.agentRing} />
        <circle cx="200" cy="200" r={RADIUS * 0.55} className={styles.agentRingInner} />

        {agents.map((agent) => {
          const rad = (agent.angle * Math.PI) / 180;
          const x = 200 + RADIUS * Math.cos(rad - Math.PI / 2);
          const y = 200 + RADIUS * Math.sin(rad - Math.PI / 2);
          return (
            <line
              key={`line-${agent.id}`}
              x1="200"
              y1="200"
              x2={x}
              y2={y}
              className={styles.agentSpoke}
              style={{ opacity: active === agent.id ? 0.5 : 0.15 }}
            />
          );
        })}
      </svg>

      <div className={styles.agentHub}>
        <span className={styles.agentHubLabel}>FORGE</span>
        <span className={styles.agentHubSub}>11 AGENTS</span>
      </div>

      {agents.map((agent) => {
        const rad = (agent.angle * Math.PI) / 180;
        const x = 50 + RADIUS * Math.cos(rad - Math.PI / 2);
        const y = 50 + RADIUS * Math.sin(rad - Math.PI / 2);
        return (
          <button
            key={agent.id}
            type="button"
            className={`${styles.agentNode} ${active === agent.id ? styles.agentNodeActive : ""}`}
            style={{
              left: `calc(50% + ${x - 200}px)`,
              top: `calc(50% + ${y - 200}px)`,
            }}
            onMouseEnter={() => setActive(agent.id)}
            onMouseLeave={() => setActive(null)}
            tabIndex={-1}
          >
            <span className={styles.agentNodeDot} />
            <span className={styles.agentNodeLabel}>{agent.label}</span>
          </button>
        );
      })}
    </div>
  );
}
