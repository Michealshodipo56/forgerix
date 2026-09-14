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
  Map as MapIcon,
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
  Terminal,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import React, { Suspense, useState, useRef, useEffect } from "react";

import { DocumentViewer } from "@/components/documents/DocumentViewer";
import GenerationProgress, { type ProgressUpdate } from "@/components/GenerationProgress/GenerationProgress";
import { useNotifications } from "@/context/NotificationsContext";
import { useProjects, ProjectLimitError } from "@/context/ProjectsContext";
import { readAgentGenerationOptions } from "@/lib/agentPipeline";
import { namingApi } from "@/lib/api/naming";
import { decorateDomains, type Domain } from "@/lib/domainDecoration";
import { projectsAPI, type ProjectDocument as ApiProjectDocument } from "@/lib/projects";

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
  aiModel?: string;
}

// ── Document display helpers ───────────────────────────────────────────────────
const DOC_TYPE_META: Record<string, { color: string; icon: React.ReactNode }> = {
  business_analysis: { color: "#059669", icon: <MapIcon size={16} /> },
  prd: { color: "#5b42f3", icon: <FileText size={16} /> },
  architecture: { color: "#0891b2", icon: <Layers size={16} /> },
  database_schema: { color: "#4f46e5", icon: <Layers size={16} /> },
  api_spec: { color: "#d97706", icon: <Code2 size={16} /> },
  frontend_spec: { color: "#7c3aed", icon: <Users size={16} /> },
  security_spec: { color: "#dc2626", icon: <Shield size={16} /> },
  backend_spec: { color: "#0284c7", icon: <BarChart3 size={16} /> },
  roadmap: { color: "#e11d48", icon: <GitBranch size={16} /> },
  cursor_prompt: { color: "#ec4899", icon: <Terminal size={16} /> },
  user_stories: { color: "#6366f1", icon: <Users size={16} /> },
};

function mapApiDocumentToUi(doc: ApiProjectDocument): ProjectDocument {
  const meta = DOC_TYPE_META[doc.documentType] || {
    color: "#5b42f3",
    icon: <FileText size={16} />,
  };

  return {
    id: doc.id,
    title: doc.title,
    icon: meta.icon,
    status: "ready",
    content: doc.content,
    color: meta.color,
  };
}

/** Instant placeholder title used the moment "Generate" is clicked, before the naming agent responds. */
function fallbackProjectTitle(idea: string): string {
  const raw = idea
    .trim()
    .split(" ")
    .slice(0, 4)
    .join(" ")
    .replace(/[^a-zA-Z0-9\s]/g, "");
  return raw ? raw.charAt(0).toUpperCase() + raw.slice(1) : "New AI Blueprint";
}

/** Plain domain-string fallback used only if the naming agent call fails. */
function fallbackDomainStrings(idea: string): string[] {
  const words = idea
    .toLowerCase()
    .split(" ")
    .filter((w) => w.length > 3)
    .slice(0, 2);
  const base = words.join("") || "myproject";
  return [
    `${base}.io`,
    `${base}.ai`,
    `get${base}.com`,
    `${base}app.com`,
    `try${base}.io`,
    `${base}.dev`,
  ];
}

/** Matches the dashboard's mini "Templates" quick-start cards (?template=<title>). */
const LEGACY_TEMPLATE_IDEAS: Record<string, string> = {
  "SaaS Starter":
    "A multi-tenant SaaS platform with team workspaces, role-based permissions, subscription billing, and an admin dashboard for managing customers.",
  "Web Application":
    "A modern web application with authentication, a responsive dashboard, and CRUD-based data management.",
  "Mobile App":
    "A cross-platform mobile app with authentication, offline-first data sync, and push notifications for key events.",
  "API Service":
    "A production-ready REST API with authentication, request validation, rate limiting, and auto-generated documentation.",
  "AI Tool / Platform":
    "An AI-powered tool that takes a plain-language task description and returns structured, editable output.",
};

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
        <div className={styles.docBadgeContainer}>
          {doc.aiModel && (
            <span
              className={styles.modelBadge}
              title={`Generated using model: ${doc.aiModel}`}
            >
              <Cpu size={10} />
              {doc.aiModel.split("/").pop() || doc.aiModel}
            </span>
          )}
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
function NewProjectPageInner() {
  const searchParams = useSearchParams();
  const { refresh: refreshProjects, patchProjectLocal, projectLimitReached, maxProjects, projects } = useProjects();
  const { addNotification } = useNotifications();
  const [idea, setIdea] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);
  const [generationJobId, setGenerationJobId] = useState<string | null>(null);
  const [apiProjectId, setApiProjectId] = useState<string | null>(null);
  const [generated, setGenerated] = useState(false);
  const [createdProjectId, setCreatedProjectId] = useState<string | null>(null);
  const [documents, setDocuments] = useState<ProjectDocument[]>([]);
  const [domains, setDomains] = useState<Domain[]>([]);
  const [isRefreshingDomains, setIsRefreshingDomains] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<ProjectDocument | null>(null);
  const [showDomains, setShowDomains] = useState(true);
  const [limitError, setLimitError] = useState<string | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [tokensUsed, setTokensUsed] = useState(0);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const resolvedNameRef = useRef<string | null>(null);

  const PROMPT_EXAMPLES = [
    "A marketplace for freelance AI agents where companies post jobs and agents bid on them",
    "An AI-powered legal document reviewer that flags risks and suggests improvements",
    "A SaaS platform for managing distributed remote teams with async video updates",
    "A real-time crypto portfolio tracker with AI predictions and alert system",
  ];

  const [exampleIdx, setExampleIdx] = useState(0);

  // Prefill from a template: /dashboard/projects/new?idea=... (Template Library,
  // "Use Template"), with a legacy ?template=<title> fallback for older links.
  useEffect(() => {
    const ideaParam = searchParams.get("idea");
    if (ideaParam?.trim()) {
      setIdea(ideaParam);
      return;
    }

    const templateParam = searchParams.get("template");
    if (templateParam && LEGACY_TEMPLATE_IDEAS[templateParam]) {
      setIdea(LEGACY_TEMPLATE_IDEAS[templateParam]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /**
   * Fire-and-forget: asks the naming agent for a real, brand-fitting project
   * name (+ matching domain candidates) and applies it once ready — renames
   * the real project (which the detail page's title reads from) and, if the
   * local dashboard-card mirror already exists, keeps that in sync too.
   * Never blocks or fails generation — naming is an enhancement, not a
   * dependency.
   */
  const refineProjectIdentity = async (projectId: string, ideaText: string) => {
    try {
      const { data } = await namingApi.suggest({ idea: ideaText });
      const top = data.candidates[0];
      if (!top?.name) return;

      resolvedNameRef.current = top.name;

      const domainStrings = data.candidates.slice(0, 2).flatMap((c) => c.domains);
      if (domainStrings.length > 0) {
        setDomains(decorateDomains(domainStrings));
      }

      await projectsAPI.updateProject(projectId, { name: top.name });
      patchProjectLocal(projectId, { title: top.name, name: top.name });
    } catch (err) {
      console.error("Failed to refine project name/domains:", err);
    }
  };

  const handleProgressUpdate = (update: ProgressUpdate) => {
    setTokensUsed(update.totalTokens || 0);
  };

  const handleGenerationComplete = async () => {
    if (!apiProjectId) {
      setIsGenerating(false);
      setGenerationJobId(null);
      return;
    }

    try {
      const apiDocs = await projectsAPI.getProjectDocuments(apiProjectId);
      const generatedDocs = apiDocs.map(mapApiDocumentToUi);
      const generatedDomains =
        domains.length > 0 ? domains : decorateDomains(fallbackDomainStrings(idea));

      setDocuments(generatedDocs);
      setDomains(generatedDomains);

      const title = resolvedNameRef.current || fallbackProjectTitle(idea);
      addNotification({
        title: "Blueprint Synthesized ✓",
        sub: `"${title}" project blueprint generated successfully!`,
        link: `/dashboard/projects/${apiProjectId}`,
        type: "project",
      });
      const availableDomain = generatedDomains.find((d) => d.available);
      if (availableDomain) {
        addNotification({
          title: "Domain Name Available!",
          sub: `${availableDomain.name} is available for purchase at ${availableDomain.price}`,
          link: `/dashboard/projects/${apiProjectId}`,
          type: "domain",
        });
      }

      void refreshProjects();
      setCreatedProjectId(apiProjectId);
      setGenerated(true);
    } catch (err) {
      setGenerationError(
        err instanceof Error ? err.message : "Failed to load generated documents.",
      );
    } finally {
      setIsGenerating(false);
      setGenerationJobId(null);
    }
  };

  const handleGenerate = async () => {
    if (!idea.trim() || isGenerating) return;

    if (projectLimitReached) {
      setLimitError(
        `Free tier includes ${maxProjects} projects. Upgrade to Pro to create more.`,
      );
      return;
    }

    setLimitError(null);
    setGenerationError(null);
    setIsGenerating(true);
    setGenerated(false);
    setDocuments([]);
    setDomains([]);
    setTokensUsed(0);
    setGenerationJobId(null);
    setApiProjectId(null);
    resolvedNameRef.current = null;

    try {
      const title = fallbackProjectTitle(idea);
      const genOptions = readAgentGenerationOptions();

      if (!genOptions.apiKey) {
        throw new Error(
          "No API key found. Open Agents / API, paste your EvoMap key, save it, then try again.",
        );
      }

      const project = await projectsAPI.createProject({
        name: title,
        description: idea.trim(),
        scaleTarget: "medium",
      });

      setApiProjectId(project.id);

      const { jobId } = await projectsAPI.startGeneration(project.id, {
        aiProvider: genOptions.aiProvider,
        aiModel: genOptions.aiModel,
        enabledAgents: genOptions.enabledAgents,
        agentModels: genOptions.agentModels,
        apiKey: genOptions.apiKey,
      });

      setGenerationJobId(jobId);

      // Refine the project's name + domain suggestions in the background —
      // does not delay or block the generation pipeline starting above.
      void refineProjectIdentity(project.id, idea);
    } catch (err) {
      if (err instanceof ProjectLimitError) {
        setLimitError(err.message);
      } else {
        setGenerationError(
          err instanceof Error
            ? err.message
            : "Generation failed. Check that you are signed in and the API is running.",
        );
      }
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

  const handleRefreshDomains = async () => {
    if (isRefreshingDomains) return;
    setIsRefreshingDomains(true);
    try {
      const { data } = await namingApi.suggest({ idea });
      const domainStrings = data.candidates.slice(0, 3).flatMap((c) => c.domains);
      setDomains(decorateDomains(domainStrings));
    } catch (err) {
      console.error("Failed to refresh domain suggestions:", err);
      setDomains(decorateDomains(fallbackDomainStrings(idea + Math.random().toString().slice(2, 6))));
    } finally {
      setIsRefreshingDomains(false);
    }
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

        {generationError && (
          <p className={styles.limitError}>{generationError}</p>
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
        {isGenerating && generationJobId && (
          <motion.div
            className={styles.generationProgress}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
          >
            <div className={styles.genProgressInner}>
              <GenerationProgress
                jobId={generationJobId}
                onComplete={() => {
                  void handleGenerationComplete();
                }}
                onError={(message) => {
                  setGenerationError(message);
                  setIsGenerating(false);
                  setGenerationJobId(null);
                }}
                onProgress={handleProgressUpdate}
              />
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
                  {tokensUsed > 0 && (
                    <span className={styles.docCount}>{tokensUsed.toLocaleString()} tokens used</span>
                  )}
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
                  {createdProjectId && (
                    <Link
                      href={`/dashboard/projects/${createdProjectId}`}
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
                    onClick={() => {
                      void handleRefreshDomains();
                    }}
                    disabled={isRefreshingDomains}
                    title="Refresh domain suggestions"
                  >
                    <RefreshCw size={14} className={isRefreshingDomains ? styles.spin : undefined} />
                    <span>{isRefreshingDomains ? "Refreshing..." : "Refresh"}</span>
                  </button>
                  <Link
                    href="/dashboard/domains"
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
                  <Link href="/dashboard/domains" className={styles.domainSideBtn}>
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
              projectId: createdProjectId || "preview",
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

export default function NewProjectPage() {
  return (
    <Suspense fallback={<div className={styles.page} />}>
      <NewProjectPageInner />
    </Suspense>
  );
}
