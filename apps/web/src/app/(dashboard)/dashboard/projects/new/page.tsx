"use client";

import { useAuth } from "@/lib/auth";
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
  XCircle,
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
import { useRouter, useSearchParams } from "next/navigation";
import React, { Suspense, useState, useRef, useEffect } from "react";

import { DocumentViewer } from "@/components/documents/DocumentViewer";
import GenerationProgress from "@/components/GenerationProgress";
import { useGeneration } from "@/context/GenerationContext";
import { useProjects, ProjectLimitError } from "@/context/ProjectsContext";
import { useAvailableModels } from "@/hooks/useAvailableModels";
import { resolveBlueprintScope, resolveGenerationModels, readAgentGenerationOptions, type BlueprintScope } from "@/lib/agentPipeline";
import { namingApi } from "@/lib/api/naming";
import { matchedDomainsFromCandidates } from "@/lib/brandDomains";
import type { Domain } from "@/lib/domainDecoration";
import { colorForDocumentType, CONTENT_AGENT_DOCS, type GenerationDoc } from "@/lib/generationDocs";
import { formatGenerationError } from "@/lib/generationError";
import { projectsAPI } from "@/lib/projects";

import { downloadMarkdownZip } from "@/lib/markdownZip";

import styles from "./page.module.css";

// ── Types ──────────────────────────────────────────────────────────────────────
type DocStatus = "ready" | "generating" | "pending" | "failed";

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

function mapGenerationDocToUi(doc: GenerationDoc): ProjectDocument {
  const meta = DOC_TYPE_META[doc.documentType] || {
    color: doc.iconColor || "#5b42f3",
    icon: <FileText size={16} />,
  };

  return {
    id: doc.id,
    title: doc.title,
    icon: meta.icon,
    status: doc.status,
    content: doc.content,
    color: meta.color || colorForDocumentType(doc.documentType),
    aiModel: doc.aiModel,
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
    if (doc.status !== "ready" || !doc.content) return;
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
            className={`${styles.docStatusBadge} ${
              doc.status === "generating"
                ? styles.docStatusGen
                : doc.status === "failed"
                  ? styles.docStatusFailed
                : doc.status === "pending"
                  ? styles.docStatusPending
                  : ""
            }`}
          >
            {doc.status === "generating" ? (
              <Loader2 size={10} className={styles.spin} />
            ) : doc.status === "failed" ? (
              <XCircle size={10} />
            ) : doc.status === "pending" ? null : (
              <Check size={10} />
            )}
            <span>
              {doc.status === "generating"
                ? "Generating"
                : doc.status === "failed"
                  ? "Failed"
                  : doc.status === "pending"
                    ? "Queued"
                    : "Ready"}
            </span>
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
          disabled={doc.status !== "ready" || !doc.content}
        >
          <BookOpen size={13} />
          <span>Open</span>
        </button>
        <button
          type="button"
          className={styles.docIconBtn}
          onClick={handleCopy}
          title="Copy"
          disabled={doc.status !== "ready" || !doc.content}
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
          disabled={doc.status !== "ready" || !doc.content}
        >
          <Download size={13} />
        </button>
      </div>
    </motion.div>
  );
}

// ── Domain Row ────────────────────────────────────────────────────────────────
function DomainRow({ domain }: { domain: Domain }) {
  const isAvailable = domain.available === true;
  const isTaken = domain.available === false;
  return (
    <div className={`${styles.domainRow} ${isTaken ? styles.domainUnavailable : ""}`}>
      <div className={styles.domainNameGroup}>
        <span className={styles.domainName}>{domain.name}</span>
        {isTaken && (
          <span className={styles.domainTakenBadge}>Taken</span>
        )}
        {domain.available === null && (
          <span className={styles.domainTakenBadge}>Unverified</span>
        )}
      </div>
      <div className={styles.domainRight}>
        <span className={styles.domainPrice}>
          {isAvailable && domain.price ? `~${domain.price}` : "—"}
        </span>
        {(isAvailable || domain.available === null) && (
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
  const accountId = useAuth().user?.id;
  const searchParams = useSearchParams();
  const router = useRouter();
  const {
    refresh: refreshProjects,
    addProjectLocal,
    projectLimitReached,
    maxProjects,
    projects,
  } = useProjects();
  const { getSession, startSession, attachProject, cancelSession } = useGeneration();
  const [idea, setIdea] = useState("");
  const { models: catalog, loading: catalogLoading, error: catalogError } = useAvailableModels();
  const [isStarting, setIsStarting] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [generationMode, setGenerationMode] = useState<BlueprintScope>("configured");
  const [elapsedSeconds, setElapsedSeconds] = useState<number | null>(null);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(searchParams.get("project"));
  const [isRefreshingDomains, setIsRefreshingDomains] = useState(false);
  const [selectedDoc, setSelectedDoc] = useState<ProjectDocument | null>(null);
  const [limitError, setLimitError] = useState<string | null>(null);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const [domainOverride, setDomainOverride] = useState<Domain[] | null>(null);
  const [exampleIdx, setExampleIdx] = useState(0);

  const session = activeProjectId ? getSession(activeProjectId) : undefined;
  const isGenerating =
    isStarting ||
    session?.status === "queued" ||
    session?.status === "running";
  const generated = session?.status === "completed";
  const documents = (session?.documents || []).map(mapGenerationDocToUi);
  const domains = domainOverride ?? session?.domains ?? [];
  const tokensUsed = session?.tokensUsed || 0;
  const createdProjectId = activeProjectId;
  const generationProgress = session?.progress || 0;
  const currentAgents = CONTENT_AGENT_DOCS.filter((agent) => (session?.activeAgents ?? [session?.currentAgent]).includes(agent.agentType));
  const generationMessage = session?.status === "queued"
    ? "Waiting to start…"
    : currentAgents.length
      ? `Generating ${currentAgents.map(agent => agent.title).join(" and ")}…`
      : session?.message || "Preparing your blueprint…";
  const startedAt = session?.startedAt;

  useEffect(() => {
    if (!isGenerating || !startedAt) {
      setElapsedSeconds(null);
      return;
    }
    const start = Date.parse(startedAt);
    if (!Number.isFinite(start)) return;
    const tick = () => setElapsedSeconds(Math.max(0, Math.floor((Date.now() - start) / 1000)));
    tick();
    const interval = window.setInterval(tick, 1000);
    return () => window.clearInterval(interval);
  }, [isGenerating, startedAt]);

  const PROMPT_EXAMPLES = [
    "A marketplace for freelance AI agents where companies post jobs and agents bid on them",
    "An AI-powered legal document reviewer that flags risks and suggests improvements",
    "A SaaS platform for managing distributed remote teams with async video updates",
    "A real-time crypto portfolio tracker with AI predictions and alert system",
  ];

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

  // Resume an in-flight (or just-finished) generation on this same page.
  useEffect(() => {
    const projectId = searchParams.get("project");
    if (!projectId) return;
    setActiveProjectId(projectId);
    void (async () => {
      const resumed = await attachProject(projectId);
      if (resumed?.idea && !idea.trim()) {
        setIdea(resumed.idea);
      }
      if (resumed?.error) {
        setGenerationError(formatGenerationError(resumed.error));
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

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
    setDomainOverride(null);
    setIsStarting(true);

    try {
      const title = fallbackProjectTitle(idea);
      const genOptions = resolveGenerationModels(catalog, readAgentGenerationOptions(accountId));
      if (!genOptions.aiModel) throw new Error("No available AI model. Configure your agents in Agents / API.");

      if (generationMode === "configured" && genOptions.configurationError) {
        throw new Error(genOptions.configurationError);
      }

      const enabledAgents = resolveBlueprintScope(generationMode, genOptions.enabledAgents);
      const agentModels = Object.fromEntries(enabledAgents.map(
        (agent) => [agent, genOptions.agentModels[agent] || genOptions.aiModel!],
      ));

      const project = await projectsAPI.createProject({
        name: title,
        description: idea.trim(),
        scaleTarget: "medium",
      });

      const { jobId } = await projectsAPI.startGeneration(project.id, {
        aiProvider: genOptions.aiProvider,
        aiModel: genOptions.aiModel,
        enabledAgents,
        agentModels,
        apiKey: genOptions.apiKey,
      });

      startSession({
        projectId: project.id,
        jobId,
        idea: idea.trim(),
        title,
        enabledAgents,
        agentModels,
      });

      addProjectLocal({
        ...project,
        status: "generating",
        progress: 0,
      });
      setActiveProjectId(project.id);
      router.replace(`/dashboard/projects/new?project=${project.id}`, { scroll: false });
      void refreshProjects();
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
    } finally {
      setIsStarting(false);
    }
  };

  const handleRetry = async () => {
    if (!session || isGenerating || !["failed","cancelled"].includes(session.status)) return;
    const genOptions = resolveGenerationModels(catalog, readAgentGenerationOptions(accountId));
    if (!genOptions.aiModel) { setGenerationError("No available AI model. Configure your agents in Agents / API."); return; }
    const ready = new Set(session.documents.filter(doc => doc.status === "ready").map(doc => doc.agentType));
    const remaining = session.enabledAgents.filter(agent => !ready.has(agent) && !session.completedAgents.includes(agent));
    if (!remaining.length) { setGenerationError("No unfinished documents to retry."); return; }
    setIsStarting(true);
    setGenerationError(null);
    try {
      const { jobId } = await projectsAPI.startGeneration(session.projectId, {
        aiProvider: genOptions.aiProvider, aiModel: genOptions.aiModel, enabledAgents: remaining,
        agentModels: Object.fromEntries(remaining.map(agent => [agent, genOptions.agentModels[agent] || genOptions.aiModel!])),
      });
      startSession({ projectId: session.projectId, jobId, idea: session.idea, title: session.title, enabledAgents: remaining, agentModels: Object.fromEntries(remaining.map(agent => [agent, genOptions.agentModels[agent] || genOptions.aiModel!])), skipNaming: true });
    } catch (error) {
      setGenerationError(error instanceof Error ? error.message : "Unable to retry generation.");
    } finally { setIsStarting(false); }
  };

  const [zipBusy, setZipBusy] = useState(false);
  const [zipError, setZipError] = useState("");
  const downloadableDocuments = documents.filter((doc) => doc.status === "ready" && doc.content.trim());

  const handleDownloadAll = async () => {
    if (zipBusy || !downloadableDocuments.length) return;
    setZipBusy(true);
    setZipError("");
    try {
      await downloadMarkdownZip(session?.title || "Project", downloadableDocuments);
    } catch {
      setZipError("Could not prepare the document ZIP. Please try again.");
    } finally {
      setZipBusy(false);
    }
  };

  const handleRefreshDomains = async () => {
    if (isRefreshingDomains) return;
    setIsRefreshingDomains(true);
    try {
      const { data } = await namingApi.suggest({ idea, candidateCount: 8, aiModel: resolveGenerationModels(catalog, readAgentGenerationOptions(accountId)).aiModel });
      const next = matchedDomainsFromCandidates(data.candidates, idea);
      if (next.length > 0) setDomainOverride(next);
    } catch (err) {
      console.error("Failed to refresh domain suggestions:", err);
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
              onClick={() => void handleDownloadAll()}
              disabled={zipBusy || downloadableDocuments.length === 0}
            >
              <DownloadCloud size={15} />
              <span>{zipBusy ? "Preparing ZIP…" : "Download ZIP"}</span>
            </button>
          )}
        </div>
      </div>

      {zipError && <p role="alert">{zipError}</p>}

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
          Create a project
        </motion.h1>

        <motion.p
          className={styles.heroSubtitle}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          Start with a project brief. Configure the generation model and produce engineering documents using your selected agents.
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

        { (generationError || session?.error) && (
          <p className={styles.limitError}>
            {formatGenerationError(generationError || session?.error || "Generation failed.")}
          </p>
        )}

        <div className={styles.creationWorkspace}>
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
            }}
            aria-label="Project brief"
            rows={9}
            disabled={isGenerating}
          />

          <div className={styles.promptFooter}>
            <span className={styles.charCount}>{idea.length} characters</span>
            <button
              type="button"
              id="generate-blueprint-btn"
              className={`${styles.generateBtn} ${isGenerating ? styles.generateBtnLoading : ""}`}
              onClick={handleGenerate}
              disabled={!idea.trim() || isGenerating || projectLimitReached || catalogLoading || catalog.length === 0}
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
        <aside className={styles.creationConfig}><h2>Document agents</h2>
          {!isGenerating && <>
          <label htmlFor="generation-mode">Blueprint scope</label>
          <select
            id="generation-mode"
            value={generationMode}
            onChange={(event) => setGenerationMode(event.target.value === "quick" ? "quick" : "configured")}
          >
            <option value="configured">Configured documents</option>
            <option value="quick">Quick plan · 3 documents</option>
          </select>
          </>}
          <p>{isGenerating
            ? "Documents appear here as agents finish. You can safely leave this page."
            : generationMode === "quick"
            ? "Generate Project Analysis, Business Analysis and a PRD first. Add more from the project later."
            : "Run your enabled agents with their saved model assignments. Platform models are available without a personal API key."}</p>{catalogLoading && <p role="status">Checking available models…</p>}{!catalogLoading && !catalog.length && <p role="alert">{catalogError || "No AI models available. Configure a provider in Agents / API."}</p>}<Link href="/dashboard/agents">Manage agents and models <ArrowUpRight size={14}/></Link><hr/><h3>From brief to blueprint</h3><ol><li>Analyze the project requirements</li><li>Run your enabled document agents</li><li>Review and export generated documents</li></ol></aside>
        </div>
      </div>

      {/* ── Live generation: compact bar, then document cards + domains ── */}
      <AnimatePresence>
        {isGenerating && (
          <motion.div
            className={styles.generationProgress}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
          >
            <div className={styles.genProgressInner}>
              <div className={styles.genStepRow}>
                <Loader2 size={14} className={styles.spin} />
                <span role="status">{generationMessage}</span>
                <span className={styles.genPercent}>{Math.round(generationProgress)}%</span>
              </div>
              <div className={styles.genBar}>
                <div className={styles.genBarFill} style={{ width: `${generationProgress}%` }} />
              </div>
              {session?.jobId && <button type="button" className={styles.downloadAllBtn} disabled={isCancelling}
                onClick={() => {
                  setIsCancelling(true);
                  void cancelSession(session.projectId).catch(error => setGenerationError(error instanceof Error ? error.message : "Could not stop generation.")).finally(() => setIsCancelling(false));
                }}>{isCancelling ? "Stopping…" : "Stop generation"}</button>}
              <p className={styles.genElapsed}>
                {elapsedSeconds !== null && `Elapsed: ${Math.floor(elapsedSeconds / 60)}m ${elapsedSeconds % 60}s. `}
                You can leave and reopen this project while it runs.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {session?.jobId && (
          <motion.div
            className={styles.outputSection}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4 }}
          >
            {["failed","cancelled"].includes(session.status) && !isGenerating && <div className={styles.retryPanel} role="status"><div><strong>Generation paused</strong><p>{formatGenerationError(generationError || session.error || "Some documents could not be generated.")}</p><p>Change model assignments in Agents / API if needed. Completed documents are retained.</p></div><button type="button" className={styles.generateBtn} onClick={() => void handleRetry()} disabled={catalogLoading || catalog.length === 0}><RefreshCw size={14}/> Retry unfinished documents</button></div>}
            <GenerationProgress
              jobId={session.jobId}
              onOpenDocument={(doc) => {
                if (doc.status !== "ready" || !doc.content) return;
                setSelectedDoc(mapGenerationDocToUi(doc));
              }}
            />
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
