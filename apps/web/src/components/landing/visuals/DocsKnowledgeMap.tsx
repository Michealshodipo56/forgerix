"use client";

import { AppEntryLink as Link } from "../AppEntryLink";

import styles from "../landing.module.css";

const nodes = [
  { id: "start", label: "START", x: 80, y: 200, href: "/register" },
  { id: "agents", label: "AGENTS", x: 200, y: 80, href: "/register" },
  { id: "api", label: "API", x: 320, y: 200, href: "/register" },
  { id: "templates", label: "TEMPLATES", x: 200, y: 320, href: "/register" },
  { id: "examples", label: "EXAMPLES", x: 120, y: 120, href: "/register" },
  { id: "integrations", label: "INTEGRATIONS", x: 280, y: 120, href: "/register" },
];

const hub = { x: 200, y: 200 };

export function DocsKnowledgeMap() {
  return (
    <div className={styles.knowledgeStage} aria-hidden>
      <div className={styles.knowledgeGlow} />
      <svg
        className={styles.knowledgeSvg}
        viewBox="0 0 400 400"
        fill="none"
      >
        {nodes.map((node) => (
          <path
            key={node.id}
            className={styles.knowledgeLine}
            d={`M ${hub.x} ${hub.y} Q ${(hub.x + node.x) / 2} ${(hub.y + node.y) / 2 - 30}, ${node.x} ${node.y}`}
          />
        ))}
        <circle className={styles.knowledgeHub} cx={hub.x} cy={hub.y} r="24" />
        <text
          className={styles.knowledgeHubLabel}
          x={hub.x}
          y={hub.y}
          textAnchor="middle"
          dy="3"
        >
          DOCS
        </text>
      </svg>

      <div className={styles.knowledgeNodes}>
        {nodes.map((node) => (
          <Link
            key={node.id}
            href={node.href}
            className={styles.knowledgeNode}
            style={{
              left: `${(node.x / 400) * 100}%`,
              top: `${(node.y / 400) * 100}%`,
            }}
            data-cursor-hover
          >
            {node.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
