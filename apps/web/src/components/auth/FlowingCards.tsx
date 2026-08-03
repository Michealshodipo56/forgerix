"use client";

import { motion } from "framer-motion";
import { 
  FileText, 
  Database, 
  Code, 
  Layout, 
  Server, 
  Package, 
  Map, 
  CheckCircle,
  Download,
  Sparkles,
  Lightbulb
} from "lucide-react";
import React from "react";

import styles from "./FlowingCards.module.css";

const cards = [
  {
    id: 1,
    icon: Lightbulb,
    title: "Your Idea / Prompt",
    description: "Build a task management SaaS with team collaboration, real-time updates and analytics.",
    delay: 0,
    x: 60,
    y: 0,
  },
  {
    id: 2,
    icon: Sparkles,
    title: "AI analyzes and structures your idea",
    description: "",
    delay: 0.1,
    x: 75,
    y: 15,
    small: true,
  },
  {
    id: 3,
    icon: FileText,
    title: "PRD Document",
    description: "Complete product requirements",
    badge: "8-24 sections",
    delay: 0.2,
    x: 15,
    y: 25,
  },
  {
    id: 4,
    icon: Layout,
    title: "Architecture",
    description: "System design & component diagram",
    badge: "5 System overview",
    delay: 0.3,
    x: 65,
    y: 30,
  },
  {
    id: 5,
    icon: Database,
    title: "Database Schema",
    description: "Tables, relations and indexes",
    badge: "schema.sql",
    delay: 0.4,
    x: 10,
    y: 45,
  },
  {
    id: 6,
    icon: Code,
    title: "API Specification",
    description: "RESTful endpoints & parameters",
    badge: "openapi.yaml",
    delay: 0.5,
    x: 60,
    y: 50,
  },
  {
    id: 7,
    icon: Layout,
    title: "Frontend Blueprint",
    description: "UI/UX structure & pages",
    badge: "frontend/",
    delay: 0.6,
    x: 15,
    y: 65,
  },
  {
    id: 8,
    icon: Server,
    title: "Backend Blueprint",
    description: "Server logic & services",
    badge: "backend/",
    delay: 0.7,
    x: 65,
    y: 62,
  },
  {
    id: 9,
    icon: Package,
    title: "AI Prompts Pack",
    description: "Optimized prompts for your project",
    badge: "prompts.md",
    delay: 0.8,
    x: 60,
    y: 75,
  },
  {
    id: 10,
    icon: Map,
    title: "Roadmap & Tasks",
    description: "Milestones, tasks & timeline",
    badge: "roadmap.md",
    delay: 0.9,
    x: 15,
    y: 88,
  },
  {
    id: 11,
    icon: CheckCircle,
    title: "Everything ready to export",
    description: "",
    delay: 1.0,
    x: 75,
    y: 92,
    small: true,
  },
];

export function FlowingCards() {
  return (
    <div className={styles.container}>
      <svg className={styles.connections} viewBox="0 0 100 100" preserveAspectRatio="none">
        <defs>
          <linearGradient id="flowGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="rgba(147, 51, 234, 0.4)" />
            <stop offset="100%" stopColor="rgba(79, 70, 229, 0.6)" />
          </linearGradient>
          <filter id="glow">
            <feGaussianBlur stdDeviation="2" result="coloredBlur"/>
            <feMerge>
              <feMergeNode in="coloredBlur"/>
              <feMergeNode in="SourceGraphic"/>
            </feMerge>
          </filter>
        </defs>
        
        {/* Flowing connection lines */}
        <motion.path
          d="M 50 0 Q 60 15, 65 30 Q 55 45, 60 50 Q 50 60, 50 75 Q 55 88, 60 100"
          fill="none"
          stroke="url(#flowGradient)"
          strokeWidth="1.5"
          filter="url(#glow)"
          initial={{ pathLength: 0, opacity: 0 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 2, ease: "easeInOut", delay: 0.5 }}
        />
      </svg>

      {/* Large Export Card at Bottom */}
      <motion.div
        className={styles.exportCard}
        initial={{ opacity: 0, y: 50, scale: 0.9 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, delay: 1.2, ease: [0.16, 1, 0.3, 1] }}
      >
        <div className={styles.exportIcon}>
          <Download size={32} />
        </div>
        <h3 className={styles.exportTitle}>Export Project</h3>
        <p className={styles.exportDescription}>
          Download everything in your preferred format
        </p>
        <div className={styles.exportFormats}>
          <span className={styles.format}>.md</span>
          <span className={styles.format}>.pdf</span>
          <span className={styles.format}>.docx</span>
          <span className={styles.format}>.zip</span>
        </div>
        <div className={styles.exportArrow}>
          <Download size={20} />
        </div>
      </motion.div>

      {/* Floating Cards */}
      {cards.map((card) => {
        const Icon = card.icon;
        return (
          <motion.div
            key={card.id}
            className={`${styles.card} ${card.small ? styles.cardSmall : ''}`}
            style={{
              left: `${card.x}%`,
              top: `${card.y}%`,
            }}
            initial={{ opacity: 0, scale: 0.8, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{
              duration: 0.5,
              delay: card.delay,
              ease: [0.16, 1, 0.3, 1],
            }}
          >
            <div className={styles.cardIcon}>
              <Icon size={card.small ? 14 : 18} />
            </div>
            <div className={styles.cardContent}>
              <h4 className={styles.cardTitle}>{card.title}</h4>
              {card.description && (
                <p className={styles.cardDescription}>{card.description}</p>
              )}
              {card.badge && (
                <span className={styles.cardBadge}>{card.badge}</span>
              )}
            </div>
          </motion.div>
        );
      })}

      {/* Floating particles */}
      {[...Array(12)].map((_, i) => (
        <motion.div
          key={`particle-${i}`}
          className={styles.particle}
          style={{
            left: `${Math.random() * 100}%`,
            top: `${Math.random() * 100}%`,
          }}
          animate={{
            y: [0, -20, 0],
            opacity: [0.2, 0.8, 0.2],
          }}
          transition={{
            duration: 3 + Math.random() * 2,
            repeat: Infinity,
            delay: Math.random() * 2,
          }}
        />
      ))}
    </div>
  );
}
