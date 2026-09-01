"use client";

import { FileText, Cpu, Database, Webhook, MapPin, Terminal, ArrowRight } from "lucide-react";

import { RevealItem, RevealStagger } from "./RevealStagger";
import styles from "./sections.module.css";

const docCards = [
  {
    icon: FileText,
    title: "PRD Document",
    points: ["Goals & Overview", "User Stories", "Requirements", "Acceptance Criteria"],
    file: "prd.md",
    color: "#6366f1",
    bg: "rgba(99, 102, 241, 0.1)",
  },
  {
    icon: Cpu,
    title: "Architecture",
    points: ["System Design", "Component Diagram", "Data Flow", "Tech Stack"],
    file: "architecture.md",
    color: "#8b5cf6",
    bg: "rgba(139, 92, 246, 0.1)",
  },
  {
    icon: Database,
    title: "Database Schema",
    points: ["Tables & Relations", "Indexes", "Constraints", "ER Diagram"],
    file: "schema.sql",
    color: "#3b82f6",
    bg: "rgba(59, 130, 246, 0.1)",
  },
  {
    icon: Webhook,
    title: "API Specification",
    points: ["Endpoints", "Parameters", "Responses", "Auth & Errors"],
    file: "openapi.yaml",
    color: "#059669",
    bg: "rgba(5, 150, 105, 0.1)",
  },
  {
    icon: MapPin,
    title: "Roadmap & Tasks",
    points: ["Milestones", "Tasks", "Timeline", "Dependencies"],
    file: "roadmap.pdf",
    color: "#d97706",
    bg: "rgba(217, 119, 6, 0.1)",
  },
  {
    icon: Terminal,
    title: "Cursor Prompts",
    points: ["AI Prompts Pack", "Code Generation", "Best Practices", "Review Checklist"],
    file: "prompts.txt",
    color: "#ec4899",
    bg: "rgba(236, 72, 153, 0.1)",
  },
];

export function LandingOutputs() {
  return (
    <section className={`${styles.section} ${styles.sectionAlt}`} id="documents">
      <div className={styles.outputsHeader}>
        <div>
          <span className={styles.eyebrow}>EVERYTHING YOU NEED</span>
          <h2 className={styles.title}>
            All the <span className={styles.titleAccent}>documents</span> your project needs
          </h2>
        </div>
        <a href="#documents" className={styles.outputsViewAllLink}>
          View all document types <ArrowRight size={14} />
        </a>
      </div>

      <RevealStagger className={styles.outputsGrid} stagger={0.06}>
        {docCards.map((card) => {
          const Icon = card.icon;
          return (
            <RevealItem key={card.title}>
              <div className={styles.outputCard} data-cursor-hover>
                <div className={styles.outputCardHeader}>
                  <div
                    className={styles.outputIconBox}
                    style={{ background: card.bg, color: card.color }}
                  >
                    <Icon size={16} />
                  </div>
                  <h3 className={styles.outputTitle}>{card.title}</h3>
                </div>
                <ul className={styles.outputPoints}>
                  {card.points.map((p) => (
                    <li key={p}>{p}</li>
                  ))}
                </ul>
                <div className={styles.outputFileChip}>{card.file}</div>
              </div>
            </RevealItem>
          );
        })}
      </RevealStagger>
    </section>
  );
}
