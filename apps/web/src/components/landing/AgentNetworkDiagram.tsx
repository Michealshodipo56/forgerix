"use client";

import {
  Briefcase,
  FileText,
  Network,
  Database,
  LayoutPanelLeft,
  Server,
  Webhook,
  ShieldCheck,
  Gauge,
  FlaskConical,
  Workflow,
} from "lucide-react";

import styles from "./sections.module.css";
import { useInViewReady } from "./useInViewReady";

const agents = [
  { icon: Briefcase, angle: 0 },
  { icon: FileText, angle: 33 },
  { icon: Network, angle: 66 },
  { icon: Database, angle: 99 },
  { icon: LayoutPanelLeft, angle: 132 },
  { icon: Server, angle: 165 },
  { icon: Webhook, angle: 198 },
  { icon: ShieldCheck, angle: 231 },
  { icon: Gauge, angle: 264 },
  { icon: FlaskConical, angle: 297 },
  { icon: Workflow, angle: 330 },
];

const orbitR = 42;

function polar(angle: number, r: number) {
  const rad = (angle * Math.PI) / 180;
  return {
    x: 50 + r * Math.cos(rad - Math.PI / 2),
    y: 50 + r * Math.sin(rad - Math.PI / 2),
  };
}

export function AgentNetworkDiagram() {
  const { ref, ready } = useInViewReady<HTMLDivElement>();

  return (
    <div
      ref={ref}
      className={`${styles.networkDiagram} ${ready ? styles.diagramReady : ""}`}
    >
      <svg
        className={styles.networkLines}
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        aria-hidden
      >
        {agents.map((a, i) => {
          const p = polar(a.angle, orbitR);
          return (
            <line
              key={i}
              x1={50}
              y1={50}
              x2={p.x}
              y2={p.y}
              className={styles.networkSpoke}
              style={{ animationDelay: `${i * 0.05}s` }}
            />
          );
        })}
      </svg>

      <div className={styles.networkHub}>
        <span className={styles.networkHubPulse} aria-hidden />
        <span className={styles.networkHubLabel}>CORE</span>
        <span className={styles.networkHubSub}>11 agents</span>
      </div>

      {agents.map((a, i) => {
        const p = polar(a.angle, orbitR);
        return (
          <div
            key={i}
            className={styles.networkNode}
            style={{
              left: `${p.x}%`,
              top: `${p.y}%`,
              animationDelay: `${0.1 + i * 0.05}s`,
            }}
          >
            <a.icon size={15} strokeWidth={1.75} />
          </div>
        );
      })}
    </div>
  );
}
