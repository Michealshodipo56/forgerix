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

// ── Mock Documents Generator ───────────────────────────────────────────────────
function generateDocuments(idea: string): ProjectDocument[] {
  const name = idea.split(" ").slice(0, 3).join("").replace(/[^a-zA-Z]/g, "");
  return [
    {
      id: "prd",
      title: "Product Requirements Document",
      icon: <FileText size={16} />,
      status: "ready",
      color: "#5b42f3",
      content: `# Product Requirements Document\n## ${idea}\n\n### Overview\nThis PRD outlines the product vision, objectives, and detailed requirements for ${idea}.\n\n### Problem Statement\nUsers currently face challenges with existing solutions. This product will address these gaps through intelligent automation and intuitive UX.\n\n### Goals & Objectives\n- Deliver a seamless user experience with <2s page load times\n- Achieve 99.9% uptime SLA for production deployment\n- Support horizontal scaling to 100k+ concurrent users\n\n### User Stories\n1. As a user, I can sign up and onboard within 60 seconds\n2. As a user, I can access core features without friction\n3. As an admin, I can monitor system health via a dashboard\n\n### Success Metrics\n- Monthly Active Users (MAU) growth of 20% MoM\n- Net Promoter Score (NPS) > 50\n- Core feature adoption rate > 70%`,
    },
    {
      id: "arch",
      title: "Architecture Blueprint",
      icon: <Layers size={16} />,
      status: "ready",
      color: "#0891b2",
      content: `# Architecture Blueprint\n## ${idea}\n\n### System Overview\nThis document describes the high-level architecture for ${idea}, including infrastructure, services, and data flows.\n\n### Architecture Pattern\n- **Style**: Microservices + Event-driven\n- **Deployment**: Kubernetes on AWS EKS\n- **API Gateway**: Kong / AWS API Gateway\n\n### Core Services\n\`\`\`\n┌─────────────────────────────────────────┐\n│            API Gateway (Kong)           │\n└──────┬──────────┬───────────┬───────────┘\n       │          │           │\n  Auth Svc   Core Svc    Notif Svc\n       │          │           │\n  PostgreSQL  MongoDB    Redis + SQS\n\`\`\`\n\n### Data Flow\n1. Client → API Gateway → Load Balancer\n2. Auth Service validates JWT tokens\n3. Core Service processes business logic\n4. Events published to message queue\n5. Notification service consumes events`,
    },
    {
      id: "roadmap",
      title: "Product Roadmap",
      icon: <Map size={16} />,
      status: "ready",
      color: "#059669",
      content: `# Product Roadmap\n## ${idea}\n\n### Phase 1 — Foundation (Weeks 1–6)\n- [ ] Core infrastructure setup\n- [ ] Authentication & authorization\n- [ ] Basic CRUD operations\n- [ ] CI/CD pipeline\n\n### Phase 2 — MVP (Weeks 7–14)\n- [ ] Feature set A implementation\n- [ ] Feature set B implementation\n- [ ] Beta testing with 50 users\n- [ ] Performance optimization\n\n### Phase 3 — Growth (Weeks 15–24)\n- [ ] Analytics integration\n- [ ] Payment processing\n- [ ] Mobile app (if applicable)\n- [ ] Marketing integrations\n\n### Phase 4 — Scale (Month 6+)\n- [ ] Enterprise features\n- [ ] Multi-region deployment\n- [ ] Advanced AI features\n- [ ] Partner API program`,
    },
    {
      id: "api",
      title: "API Schema",
      icon: <Code2 size={16} />,
      status: "ready",
      color: "#d97706",
      content: `# API Schema\n## ${idea} — REST API v1\n\n### Base URL\n\`https://api.${name.toLowerCase()}.com/v1\`\n\n### Authentication\nBearer token via JWT (15min expiry + refresh token)\n\n### Endpoints\n\n\`\`\`yaml\nPOST   /auth/register      # Create account\nPOST   /auth/login         # Get tokens\nPOST   /auth/refresh       # Refresh access token\nGET    /users/me           # Get current user\nPATCH  /users/me           # Update profile\nGET    /projects           # List projects\nPOST   /projects           # Create project\nGET    /projects/:id       # Get project\nPATCH  /projects/:id       # Update project\nDELETE /projects/:id       # Delete project\n\`\`\`\n\n### Response Format\n\`\`\`json\n{\n  "success": true,\n  "data": {},\n  "meta": { "page": 1, "total": 100 },\n  "error": null\n}\n\`\`\``,
    },
    {
      id: "ux",
      title: "UX Research Report",
      icon: <Users size={16} />,
      status: "ready",
      color: "#7c3aed",
      content: `# UX Research Report\n## ${idea}\n\n### Executive Summary\nUser research conducted across 3 rounds of interviews (n=24) reveals key pain points and opportunities for ${idea}.\n\n### Key Findings\n1. **Onboarding friction** — 68% of users drop off during sign-up if > 3 steps\n2. **Search is critical** — 89% of users rely on search as primary navigation\n3. **Mobile-first** — 72% access similar tools via mobile devices\n\n### User Personas\n\n**Primary: The Power User**\n- Age: 28–40, tech-savvy professional\n- Goal: Efficiency and automation\n- Pain: Too many manual steps\n\n**Secondary: The Casual User**  \n- Age: 20–35, non-technical\n- Goal: Simple, quick outcomes\n- Pain: Overwhelming complexity\n\n### Recommendations\n- Limit onboarding to 2 steps max\n- Implement global search as hero feature\n- Progressive disclosure for advanced features`,
    },
    {
      id: "security",
      title: "Security Specification",
      icon: <Shield size={16} />,
      status: "ready",
      color: "#dc2626",
      content: `# Security Specification\n## ${idea}\n\n### Security Model\nZero-trust architecture with defense in depth strategy.\n\n### Authentication & Authorization\n- OAuth 2.0 + OIDC for federated identity\n- JWT with RS256 signing (15min access, 7day refresh)\n- Role-based access control (RBAC) with 4 permission tiers\n- MFA required for admin accounts\n\n### Data Protection\n- AES-256 encryption at rest (AWS KMS managed keys)\n- TLS 1.3 enforced for all traffic\n- PII data hashing (bcrypt, cost factor 12)\n- GDPR-compliant data handling with audit trail\n\n### Infrastructure Security\n- WAF with OWASP ruleset enabled\n- DDoS protection via Cloudflare\n- Private VPC with no public subnet access\n- Secrets managed via AWS Secrets Manager\n\n### Compliance\n- SOC 2 Type II roadmap\n- GDPR & CCPA compliance built-in\n- Penetration testing scheduled quarterly`,
    },
    {
      id: "analytics",
      title: "Analytics Strategy",
      icon: <BarChart3 size={16} />,
      status: "ready",
      color: "#0284c7",
      content: `# Analytics Strategy\n## ${idea}\n\n### Tracking Philosophy\nPrivacy-first analytics with explicit consent and anonymized data.\n\n### Key Metrics (North Star)\n- **Activation Rate**: % users completing core action within 24h\n- **Retention D7/D30**: User retention at 7 and 30 days\n- **Feature Adoption**: % of MAU using each core feature\n\n### Tool Stack\n- **Product Analytics**: PostHog (self-hosted)\n- **Error Tracking**: Sentry\n- **Infrastructure**: Datadog APM\n- **Business**: Metabase on PostgreSQL\n\n### Event Schema\n\`\`\`json\n{\n  "event": "project_created",\n  "userId": "anon_xyz",\n  "properties": {\n    "scale": "medium",\n    "source": "dashboard"\n  },\n  "timestamp": "2026-08-03T14:00:00Z"\n}\n\`\`\``,
    },
    {
      id: "devops",
      title: "DevOps & CI/CD Blueprint",
      icon: <GitBranch size={16} />,
      status: "ready",
      color: "#e11d48",
      content: `# DevOps & CI/CD Blueprint\n## ${idea}\n\n### Pipeline Overview\nGitHub Actions → Docker Build → ECR → EKS Rolling Deploy\n\n### Git Strategy\n- **Trunk-based development** with short-lived feature branches\n- Protected \`main\` branch (2x code review required)\n- Semantic versioning (SemVer 2.0)\n- Conventional commits enforced via commit-lint\n\n### CI Steps\n1. Lint (ESLint + Prettier)\n2. Type check (tsc --noEmit)\n3. Unit tests (Vitest)\n4. Integration tests (Playwright)\n5. Security scan (Snyk + Trivy)\n6. Docker build & push to ECR\n\n### CD Strategy\n- **Staging**: Auto-deploy on merge to \`main\`\n- **Production**: Blue/green deployment with 5% canary\n- **Rollback**: Automated on P99 latency > 500ms\n\n### Infrastructure as Code\n- Terraform for AWS resources\n- Helm charts for Kubernetes workloads\n- ArgoCD for GitOps deployment`,
    },
  ];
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
          <DocModal doc={selectedDoc} onClose={() => setSelectedDoc(null)} />
        )}
      </AnimatePresence>
    </div>
  );
}
