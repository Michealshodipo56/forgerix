"use client";

import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  Sparkles,
  Send,
  RefreshCw,
  Download,
  Copy,
  Check,
  Globe,
  ExternalLink,
  FileText,
  Map,
  BookOpen,
  Code2,
  Users,
  Shield,
  BarChart3,
  ChevronDown,
  ChevronUp,
  X,
  Loader2,
  DownloadCloud,
  ArrowUpRight,
  Lightbulb,
  Cpu,
  Layers,
  GitBranch,
} from "lucide-react";
import Link from "next/link";
import React, { useState, useRef, useEffect } from "react";

import { useProjects, ProjectLimitError, type UserProject } from "@/context/ProjectsContext";
import { DocumentViewer } from "@/components/documents/DocumentViewer";

import styles from "./page.module.css";

// ── Types ──────────────────────────────────────────────────────────────────────
type DocStatus = "ready" | "generating" | "pending";

interface ProjectDocument {
  id: string;
  title: string;
  icon: React.ReactNode;
  status: DocStatus;
  content: string;
  color: string;
}

interface Domain {
  name: string;
  price: string;
  available: boolean;
  tld: string;
}

// ── Dynamic Documents Generator ────────────────────────────────────────────────
function generateBusinessAnalysisContent(idea: string): string {
  const cleanIdea = idea.trim();
  const title = cleanIdea.split(" ").slice(0, 4).join(" ");
  return `# Business Analysis Document
## ${title}

## 1. Executive Summary
This document provides a comprehensive business analysis for ${cleanIdea}. The product addresses a critical gap in the market by automating complex workflows and empowering users with intelligent, strategic capabilities. Our primary recommendation is to deploy a targeted MVP to validate core user engagement and retention before scaling infrastructure.

## 2. Key Assumptions
- **Target Audience Adoption:** Target users are seeking a streamlined, modern alternative to fragmented manual workflows.
- **Willingness to Pay:** Users and organizations will pay for automated efficiency, time savings, and higher quality outputs.
- **Technical Feasibility:** Modern cloud APIs and scalable database architectures can support low-latency generations and interactions.

## 3. Problem Statement
Users attempting to execute "${cleanIdea}" currently suffer from high cognitive overhead, manual coordination across multiple tools, and lack of standardized best practices. This leads to wasted time, inconsistent quality, and delayed execution.

## 4. Target Audience
- **Primary Users:** Founders, product managers, and developers building early-stage or enterprise software products.
- **Secondary Users:** Consultants, agency teams, and business analysts seeking accelerated discovery and planning.
- **User Context:** High-velocity environments where speed-to-market and strategic clarity directly impact success.

## 5. Market Opportunity
The market demand for AI-driven planning and automated productivity platforms is experiencing rapid expansion. Current market solutions are either too rigid or lack deep domain awareness, creating a strong market opportunity for specialized solutions built around ${cleanIdea}.

## 6. Competitive Landscape
- **Direct Alternatives:** Generic AI chat assistants (require manual prompting and lack structured multi-agent coordination).
- **Indirect Alternatives:** Legacy consulting tools and manual template spreadsheets.
- **Differentiation:** ${title} provides structured, pipeline-governed outputs specifically tailored to the domain with zero prompt engineering required by the end user.

## 7. Value Proposition & Differentiation
- **Speed to Execution:** Reduces planning time from weeks to minutes.
- **Standardized Quality:** Enforces industry best-practice structures across all outputs.
- **Integrated Workflow:** Ensures seamless handoffs between strategic planning and downstream implementation.

## 8. Business Model
- **Primary Model:** Value-based SaaS subscription with tiered usage limits.
- **Secondary Model:** Usage-based credits for high-volume enterprise generations.
- **Monetization Trigger:** Access to advanced model suites and collaborative team workspaces.

## 9. MVP Scope & Validation Focus
- **Must-Have for MVP:** Core generation engine for ${cleanIdea}, document export, and essential project settings.
- **Defer Until Later:** Multi-user team permissions, custom domain integration, and automated third-party webhooks.
- **Core Validation Question:** Do users regularly return to generate and export secondary phase blueprints for their projects?

## 10. Risks & Challenges
1. **Model Rate Limits & Latency:** High load may impact response times. *Mitigation:* Multi-provider fallback architecture.
2. **User Retention:** Users might generate once and abandon. *Mitigation:* Introduce persistent memory, version history, and interactive iteration.
3. **Data Security:** Enterprise users require strict data isolation. *Mitigation:* Zero-retention privacy policies and KMS encryption.

## 11. Success Metrics
- **Activation Rate:** > 65% of signups generating a full blueprint within 24 hours.
- **D30 Retention:** > 30% monthly active user retention.
- **Export Rate:** > 80% of generated documents downloaded or copied.

## 12. Recommended Next Steps
1. Conduct 10 structured interviews with target users to validate problem severity.
2. Deploy the MVP targeting a single core persona segment.
3. Establish key analytics events to monitor activation and drop-off points.

---

## Key Inputs for Downstream Planning
* **Core Problem:** Manual, fragmented planning workflows causing execution delays.
* **Primary User:** Founders and product builders executing on ${cleanIdea}.
* **Core Value Proposition:** Automated, end-to-end strategic blueprint synthesis.
* **Primary Business Model:** Tiered SaaS Subscription.
* **MVP Focus:** Core blueprint generation and document export.
* **Critical Assumptions:** Users prefer structured outputs over generic chat prompts.
* **Critical Risks or Constraints:** AI provider latency and rate-limiting.`;
}

function generateDocuments(idea: string): ProjectDocument[] {
  const name = idea.split(" ").slice(0, 3).join("").replace(/[^a-zA-Z]/g, "");

  // Read enabled agents from localStorage
  let activeAgentIds: Set<string> | null = null;
  try {
    const raw = typeof window !== "undefined" ? localStorage.getItem("promptforge_agent_configs") : null;
    if (raw) {
      const configs = JSON.parse(raw) as { id: string; active?: boolean }[];
      const activeList = configs.filter((c) => c.active !== false).map((c) => c.id);
      if (activeList.length > 0) {
        activeAgentIds = new Set(activeList);
      }
    }
  } catch {
    // fallback to all
  }

  const allPossibleDocs: { agentId: string; doc: ProjectDocument }[] = [
    {
      agentId: "biz-analysis",
      doc: {
        id: "biz-analysis",
        title: "Business Analysis Document",
        icon: <Map size={16} />,
        status: "ready",
        color: "#059669",
        content: generateBusinessAnalysisContent(idea),
      },
    },
    {
      agentId: "prd",
      doc: {
        id: "prd",
        title: "Product Requirements Document",
        icon: <FileText size={16} />,
        status: "ready",
        color: "#5b42f3",
        content: `# Product Requirements Document\n## ${idea}\n\n### Overview\nThis PRD outlines the product vision, objectives, and detailed requirements for ${idea}.\n\n### Problem Statement\nUsers currently face challenges with existing solutions. This product will address these gaps through intelligent automation and intuitive UX.\n\n### Goals & Objectives\n- Deliver a seamless user experience with <2s page load times\n- Achieve 99.9% uptime SLA for production deployment\n- Support horizontal scaling to 100k+ concurrent users\n\n### User Stories\n1. As a user, I can sign up and onboard within 60 seconds\n2. As a user, I can access core features without friction\n3. As an admin, I can monitor system health via a dashboard\n\n### Success Metrics\n- Monthly Active Users (MAU) growth of 20% MoM\n- Net Promoter Score (NPS) > 50\n- Core feature adoption rate > 70%`,
      },
    },
    {
      agentId: "sys-arch",
      doc: {
        id: "arch",
        title: "Architecture Blueprint",
        icon: <Layers size={16} />,
        status: "ready",
        color: "#0891b2",
        content: `# Architecture Blueprint\n## ${idea}\n\n### System Overview\nThis document describes the high-level architecture for ${idea}, including infrastructure, services, and data flows.\n\n### Architecture Pattern\n- **Style**: Microservices + Event-driven\n- **Deployment**: Kubernetes on AWS EKS\n- **API Gateway**: Kong / AWS API Gateway\n\n### Core Services\n\`\`\`\n┌─────────────────────────────────────────┐\n│            API Gateway (Kong)           │\n└──────┬──────────┬───────────┬───────────┘\n       │          │           │\n  Auth Svc   Core Svc    Notif Svc\n       │          │           │\n  PostgreSQL  MongoDB    Redis + SQS\n\`\`\`\n\n### Data Flow\n1. Client → API Gateway → Load Balancer\n2. Auth Service validates JWT tokens\n3. Core Service processes business logic\n4. Events published to message queue\n5. Notification service consumes events`,
      },
    },
    {
      agentId: "db-design",
      doc: {
        id: "db-design",
        title: "Database Schema Blueprint",
        icon: <Layers size={16} />,
        status: "ready",
        color: "#4f46e5",
        content: `# Database Schema Blueprint\n## ${idea}\n\n### Database Engine\nPostgreSQL 16 with Row-Level Security (RLS)\n\n### ERD / Table Schema\n\`\`\`sql\nCREATE TABLE users (\n  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),\n  email VARCHAR(255) UNIQUE NOT NULL,\n  created_at TIMESTAMPTZ DEFAULT NOW()\n);\n\nCREATE TABLE projects (\n  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),\n  user_id UUID REFERENCES users(id) ON DELETE CASCADE,\n  name VARCHAR(255) NOT NULL,\n  description TEXT,\n  created_at TIMESTAMPTZ DEFAULT NOW()\n);\n\`\`\``,
      },
    },
    {
      agentId: "api-spec",
      doc: {
        id: "api",
        title: "API Schema",
        icon: <Code2 size={16} />,
        status: "ready",
        color: "#d97706",
        content: `# API Schema\n## ${idea} — REST API v1\n\n### Base URL\n\`https://api.${name.toLowerCase()}.com/v1\`\n\n### Authentication\nBearer token via JWT (15min expiry + refresh token)\n\n### Endpoints\n\n\`\`\`yaml\nPOST   /auth/register      # Create account\nPOST   /auth/login         # Get tokens\nGET    /projects           # List projects\nPOST   /projects           # Create project\nGET    /projects/:id       # Get project\n\`\`\``,
      },
    },
    {
      agentId: "frontend-bp",
      doc: {
        id: "ux",
        title: "UX Research Report",
        icon: <Users size={16} />,
        status: "ready",
        color: "#7c3aed",
        content: `# UX Research Report\n## ${idea}\n\n### Executive Summary\nUser research conducted across target users reveals key pain points and opportunities for ${idea}.\n\n### Recommendations\n- Limit onboarding to 2 steps max\n- Implement global search as hero feature\n- Progressive disclosure for advanced features`,
      },
    },
    {
      agentId: "security",
      doc: {
        id: "security",
        title: "Security Specification",
        icon: <Shield size={16} />,
        status: "ready",
        color: "#dc2626",
        content: `# Security Specification\n## ${idea}\n\n### Security Model\nZero-trust architecture with defense in depth strategy.\n\n### Compliance\n- AES-256 encryption at rest\n- TLS 1.3 enforced for all traffic`,
      },
    },
    {
      agentId: "backend-bp",
      doc: {
        id: "analytics",
        title: "Analytics Strategy",
        icon: <BarChart3 size={16} />,
        status: "ready",
        color: "#0284c7",
        content: `# Analytics Strategy\n## ${idea}\n\n### Tracking Philosophy\nPrivacy-first analytics with explicit consent and anonymized data.\n\n### Key Metrics\n- Activation Rate (% completing core action within 24h)\n- D30 Retention`,
      },
    },
    {
      agentId: "devops",
      doc: {
        id: "devops",
        title: "DevOps & CI/CD Blueprint",
        icon: <GitBranch size={16} />,
        status: "ready",
        color: "#e11d48",
        content: `# DevOps & CI/CD Blueprint\n## ${idea}\n\n### Pipeline Overview\nGitHub Actions → Docker Build → Cloud Deploy`,
      },
    },
  ];

  if (!activeAgentIds) {
    return allPossibleDocs.map((item) => item.doc);
  }

  const filtered = allPossibleDocs
    .filter((item) => activeAgentIds!.has(item.agentId))
    .map((item) => item.doc);

  // Fallback: if user disabled everything, return at least the business analysis or first active
  return filtered.length > 0 ? filtered : [allPossibleDocs[0].doc];
}

// ── Mock Domains ──────────────────────────────────────────────────────────────
function generateDomains(idea: string): Domain[] {
  const words = idea
    .toLowerCase()
    .split(" ")
    .filter((w) => w.length > 3)
    .slice(0, 2);
  const base = words.join("") || "myproject";
  return [
    { name: `${base}.io`, price: "$49/yr", available: true, tld: ".io" },
    { name: `${base}.ai`, price: "$89/yr", available: true, tld: ".ai" },
    { name: `get${base}.com`, price: "$12/yr", available: true, tld: ".com" },
    { name: `${base}app.com`, price: "$15/yr", available: false, tld: ".com" },
    {
      name: `try${base}.io`,
      price: "$49/yr",
      available: true,
      tld: ".io",
    },
    {
      name: `${base}.dev`,
      price: "$25/yr",
      available: true,
      tld: ".dev",
    },
  ];
}

// ── Document Viewer Modal ──────────────────────────────────────────────────────
function DocModal({
  doc,
  onClose,
}: {
  doc: ProjectDocument;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(doc.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const blob = new Blob([doc.content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${doc.title.replace(/\s+/g, "_")}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <motion.div
        className={styles.docModal}
        initial={{ opacity: 0, scale: 0.95, y: 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 10 }}
        transition={{ duration: 0.2 }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className={styles.docModalHeader}>
          <div className={styles.docModalTitle}>
            <div
              className={styles.docModalIcon}
              style={{ background: `${doc.color}22`, color: doc.color }}
            >
              {doc.icon}
            </div>
            <span>{doc.title}</span>
          </div>
          <div className={styles.docModalActions}>
            <button
              type="button"
              className={styles.docActionBtn}
              onClick={handleCopy}
              title="Copy to clipboard"
            >
              {copied ? <Check size={15} /> : <Copy size={15} />}
              <span>{copied ? "Copied!" : "Copy"}</span>
            </button>
            <button
              type="button"
              className={styles.docActionBtn}
              onClick={handleDownload}
              title="Download as markdown"
            >
              <Download size={15} />
              <span>Download</span>
            </button>
            <button
              type="button"
              className={styles.docModalClose}
              onClick={onClose}
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>
        </div>
        <div className={styles.docModalBody}>
          <pre className={styles.docContent}>{doc.content}</pre>
        </div>
      </motion.div>
    </div>
  );
}

// ── Document Card ──────────────────────────────────────────────────────────────
function DocCard({
  doc,
  onClick,
  onDownload,
}: {
  doc: ProjectDocument;
  onClick: () => void;
  onDownload: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (e: React.MouseEvent) => {
    e.stopPropagation();
    await navigator.clipboard.writeText(doc.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <motion.div
      className={styles.docCard}
      whileHover={{ y: -2, scale: 1.01 }}
      transition={{ duration: 0.18 }}
    >
      <div className={styles.docCardHeader}>
        <div
          className={styles.docCardIcon}
          style={{ background: `${doc.color}20`, color: doc.color }}
        >
          {doc.icon}
        </div>
        <div
          className={`${styles.docStatusBadge} ${doc.status === "generating" ? styles.docStatusGen : ""}`}
        >
          {doc.status === "generating" ? (
            <Loader2 size={10} className={styles.spin} />
          ) : (
            <Check size={10} />
          )}
          <span>{doc.status === "generating" ? "Generating" : "Ready"}</span>
        </div>
      </div>
      <h3 className={styles.docCardTitle}>{doc.title}</h3>
      <div className={styles.docCardActions}>
        <button
          type="button"
          className={styles.docOpenBtn}
          onClick={onClick}
          title="Open document"
        >
          <BookOpen size={13} />
          <span>Open</span>
        </button>
        <button
          type="button"
          className={styles.docIconBtn}
          onClick={handleCopy}
          title="Copy"
        >
          {copied ? <Check size={13} /> : <Copy size={13} />}
        </button>
        <button
          type="button"
          className={styles.docIconBtn}
          onClick={(e) => {
            e.stopPropagation();
            onDownload();
          }}
          title="Download"
        >
          <Download size={13} />
        </button>
      </div>
    </motion.div>
  );
}

// ── Domain Row ────────────────────────────────────────────────────────────────
function DomainRow({ domain }: { domain: Domain }) {
  return (
    <div className={`${styles.domainRow} ${!domain.available ? styles.domainUnavailable : ""}`}>
      <div className={styles.domainNameGroup}>
        <span className={styles.domainName}>{domain.name}</span>
        {!domain.available && (
          <span className={styles.domainTakenBadge}>Taken</span>
        )}
      </div>
      <div className={styles.domainRight}>
        <span className={styles.domainPrice}>{domain.price}</span>
        {domain.available && (
          <a
            href={`https://www.namecheap.com/domains/registration/results/?domain=${domain.name}`}
            target="_blank"
            rel="noopener noreferrer"
            className={styles.domainRegisterBtn}
          >
            <span>Register</span>
            <ArrowUpRight size={11} />
          </a>
        )}
      </div>
    </div>
  );
}

// ── Generating Animation ───────────────────────────────────────────────────────
const GENERATION_STEPS = [
  "Analyzing your idea...",
  "Crafting PRD & Requirements...",
  "Designing Architecture Blueprint...",
  "Building Product Roadmap...",
  "Generating API Schema...",
  "Compiling UX Research...",
  "Writing Security Specification...",
  "Finalizing DevOps Blueprint...",
  "Matching domain names...",
  "Blueprint complete ✓",
];

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function NewProjectPage() {
  const { addProject, projectLimitReached, maxProjects, projects } = useProjects();
  const [idea, setIdea] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationStep, setGenerationStep] = useState(0);
  const [generated, setGenerated] = useState(false);
  const [createdProject, setCreatedProject] = useState<UserProject | null>(null);
  const [documents, setDocuments] = useState<ProjectDocument[]>([]);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<ProjectDocument | null>(null);
  const [showDomains, setShowDomains] = useState(true);
  const [limitError, setLimitError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const PROMPT_EXAMPLES = [
    "A marketplace for freelance AI agents where companies post jobs and agents bid on them",
    "An AI-powered legal document reviewer that flags risks and suggests improvements",
    "A SaaS platform for managing distributed remote teams with async video updates",
    "A real-time crypto portfolio tracker with AI predictions and alert system",
  ];

  const [exampleIdx, setExampleIdx] = useState(0);

  const handleGenerate = async () => {
    if (!idea.trim() || isGenerating) return;

    if (projectLimitReached) {
      setLimitError(
        `Free tier includes ${maxProjects} projects. Upgrade to Pro to create more.`,
      );
      return;
    }

    setLimitError(null);
    setIsGenerating(true);
    setGenerationStep(0);

    // Simulate step-by-step generation
    for (let i = 0; i < GENERATION_STEPS.length; i++) {
      await new Promise((r) => setTimeout(r, 420));
      setGenerationStep(i);
    }

    const generatedDocs = generateDocuments(idea);
    const generatedDomains = generateDomains(idea);

    setDocuments(generatedDocs);
    setDomains(generatedDomains);

    try {
      // Save project into ProjectsContext
      const newProj = addProject({
        idea,
        documents: generatedDocs.map((d) => ({
          id: d.id,
          title: d.title,
          iconName: d.id,
          status: d.status,
          content: d.content,
          color: d.color,
        })),
        domains: generatedDomains,
      });

      setCreatedProject(newProj);
      setGenerated(true);
    } catch (err) {
      if (err instanceof ProjectLimitError) {
        setLimitError(err.message);
      } else {
        setLimitError("Could not create project. Please try again.");
      }
    } finally {
      setIsGenerating(false);
    }
  };

  const handleDownloadAll = () => {
    documents.forEach((doc) => {
      const blob = new Blob([doc.content], { type: "text/markdown" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${doc.title.replace(/\s+/g, "_")}.md`;
      a.click();
      URL.revokeObjectURL(url);
    });
  };

  const handleRefreshDomains = () => {
    const shuffled = generateDomains(idea + Math.random().toString().slice(2, 6));
    setDomains(shuffled);
  };

  const handleDownloadDoc = (doc: ProjectDocument) => {
    const blob = new Blob([doc.content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${doc.title.replace(/\s+/g, "_")}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Auto-resize textarea
  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${textareaRef.current.scrollHeight}px`;
    }
  }, [idea]);

  return (
    <div className={styles.page}>
      {/* ── Header ── */}
      <div className={styles.pageHeader}>
        <Link href="/dashboard" className={styles.backLink}>
          <ArrowLeft size={16} />
          <span>Back to Dashboard</span>
        </Link>
        <div className={styles.headerRight}>
          {generated && (
            <button
              type="button"
              className={styles.downloadAllBtn}
              onClick={handleDownloadAll}
            >
              <DownloadCloud size={15} />
              <span>Download All Docs</span>
            </button>
          )}
        </div>
      </div>

      {/* ── Hero Prompt Area ── */}
      <div className={styles.heroSection}>
        <motion.div
          className={styles.heroBadge}
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Cpu size={13} />
          <span>AI Project Studio</span>
        </motion.div>

        <motion.h1
          className={styles.heroTitle}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
        >
          Describe your idea.<br />
          <span className={styles.heroTitleAccent}>Get a full blueprint.</span>
        </motion.h1>

        <motion.p
          className={styles.heroSubtitle}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          Tell the AI what you want to build — it will generate a PRD, architecture,
          roadmap, API schema, and every other strategic document your project needs.
        </motion.p>

        {projectLimitReached && (
          <motion.div
            className={styles.limitBanner}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.22 }}
          >
            <div className={styles.limitBannerText}>
              <strong>Free tier limit reached</strong>
              <span>
                You&apos;ve used {projects.length} of {maxProjects} free projects.
                Upgrade to Pro for unlimited projects and full model access.
              </span>
            </div>
            <Link href="/dashboard/billing" className={styles.limitUpgradeBtn}>
              Upgrade to Pro
            </Link>
          </motion.div>
        )}

        {limitError && !projectLimitReached && (
          <p className={styles.limitError}>{limitError}</p>
        )}

        {/* ── Idea Input Box ── */}
        <motion.div
          className={styles.promptBox}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25 }}
        >
          <div className={styles.promptHeader}>
            <div className={styles.promptHeaderLeft}>
              <Lightbulb size={15} className={styles.promptHeaderIcon} />
              <span>Your Project Idea</span>
            </div>
            <button
              type="button"
              className={styles.exampleBtn}
              onClick={() => {
                setIdea(PROMPT_EXAMPLES[(exampleIdx + 1) % PROMPT_EXAMPLES.length]);
                setExampleIdx((i) => (i + 1) % PROMPT_EXAMPLES.length);
              }}
            >
              <Sparkles size={12} />
              <span>Try an example</span>
            </button>
          </div>

          <textarea
            ref={textareaRef}
            id="project-idea-input"
            className={styles.ideaTextarea}
            placeholder="Describe your project idea in detail. The more context you give, the better the output will be. Include things like: who it's for, what problem it solves, key features, technologies you prefer, and scale expectations..."
            value={idea}
            onChange={(e) => {
              setIdea(e.target.value);
              setGenerated(false);
            }}
            rows={4}
            disabled={isGenerating}
          />

          <div className={styles.promptFooter}>
            <span className={styles.charCount}>{idea.length} characters</span>
            <button
              type="button"
              id="generate-blueprint-btn"
              className={`${styles.generateBtn} ${isGenerating ? styles.generateBtnLoading : ""}`}
              onClick={handleGenerate}
              disabled={!idea.trim() || isGenerating || projectLimitReached}
            >
              {isGenerating ? (
                <>
                  <Loader2 size={15} className={styles.spin} />
                  <span>Generating...</span>
                </>
              ) : (
                <>
                  <Send size={15} />
                  <span>Generate Blueprint</span>
                </>
              )}
            </button>
          </div>
        </motion.div>
      </div>

      {/* ── Generation Progress ── */}
      <AnimatePresence>
        {isGenerating && (
          <motion.div
            className={styles.generationProgress}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
          >
            <div className={styles.genProgressInner}>
              <div className={styles.genBar}>
                <motion.div
                  className={styles.genBarFill}
                  animate={{
                    width: `${((generationStep + 1) / GENERATION_STEPS.length) * 100}%`,
                  }}
                  transition={{ duration: 0.4 }}
                />
              </div>
              <div className={styles.genStepRow}>
                <Loader2 size={14} className={styles.spin} />
                <span>{GENERATION_STEPS[generationStep]}</span>
                <span className={styles.genPercent}>
                  {Math.round(((generationStep + 1) / GENERATION_STEPS.length) * 100)}%
                </span>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Generated Output ── */}
      <AnimatePresence>
        {generated && documents.length > 0 && (
          <motion.div
            className={styles.outputSection}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            {/* Documents Grid */}
            <div className={styles.sectionBlock}>
              <div className={styles.sectionBlockHeader}>
                <div className={styles.sectionBlockTitle}>
                  <Sparkles size={15} className={styles.sectionIcon} />
                  <h2>Generated Documents</h2>
                  <span className={styles.docCount}>{documents.length} files</span>
                </div>
                <div style={{ display: "flex", gap: "8px", alignItems: "center" }}>
                  <button
                    type="button"
                    className={styles.downloadAllBtn}
                    onClick={handleDownloadAll}
                  >
                    <DownloadCloud size={14} />
                    <span>Download All</span>
                  </button>
                  {createdProject && (
                    <Link
                      href={`/dashboard/projects/${createdProject.id}`}
                      className={styles.downloadAllBtn}
                      style={{ background: "#5b42f3", color: "#ffffff", border: "none", textDecoration: "none" }}
                    >
                      <ArrowUpRight size={14} />
                      <span>Open Workspace</span>
                    </Link>
                  )}
                </div>
              </div>

              <div className={styles.docsGrid}>
                {documents.map((doc, i) => (
                  <motion.div
                    key={doc.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.05 }}
                  >
                    <DocCard
                      doc={doc}
                      onClick={() => setSelectedDoc(doc)}
                      onDownload={() => handleDownloadDoc(doc)}
                    />
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Matched Domains */}
            <div className={styles.sectionBlock}>
              <div className={styles.sectionBlockHeader}>
                <div className={styles.sectionBlockTitle}>
                  <Globe size={15} className={styles.sectionIcon} />
                  <h2>Matched Domains</h2>
                  <span className={styles.docCount}>
                    {domains.filter((d) => d.available).length} available
                  </span>
                </div>
                <div className={styles.domainActions}>
                  <button
                    type="button"
                    className={styles.refreshBtn}
                    onClick={handleRefreshDomains}
                    title="Refresh domain suggestions"
                  >
                    <RefreshCw size={14} />
                    <span>Refresh</span>
                  </button>
                  <Link
                    href="/dashboard/templates"
                    className={styles.domainPageBtn}
                  >
                    <ExternalLink size={13} />
                    <span>Search manually</span>
                  </Link>
                </div>
              </div>

              <div className={styles.domainsSection}>
                <div className={styles.domainsList}>
                  {domains.map((domain, i) => (
                    <motion.div
                      key={domain.name}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.06 }}
                    >
                      <DomainRow domain={domain} />
                    </motion.div>
                  ))}
                </div>

                <div className={styles.domainSideCard}>
                  <div className={styles.domainSideIcon}>
                    <Globe size={20} />
                  </div>
                  <p className={styles.domainSideTitle}>Need a perfect domain?</p>
                  <p className={styles.domainSideText}>
                    Paste your idea into the Domain Search page to get AI-powered,
                    brand-ready domain suggestions tailored to your vision.
                  </p>
                  <Link href="/dashboard/templates" className={styles.domainSideBtn}>
                    <span>Open Domain Search</span>
                    <ArrowUpRight size={14} />
                  </Link>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── Document Viewer Modal ── */}
      <AnimatePresence>
        {selectedDoc && (
          <DocumentViewer
            document={{
              id: selectedDoc.id,
              projectId: createdProject?.id || "preview",
              documentType: selectedDoc.id,
              title: selectedDoc.title,
              content: selectedDoc.content,
              version: 1,
              isActive: true,
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            }}
            isOpen={!!selectedDoc}
            onClose={() => setSelectedDoc(null)}
            readOnly
          />
        )}
      </AnimatePresence>
    </div>
  );
}
