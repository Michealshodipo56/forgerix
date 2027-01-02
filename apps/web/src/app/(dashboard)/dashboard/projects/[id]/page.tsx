"use client";

import { useAuth } from "@/lib/auth";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Brain,
  CheckCircle2,
  Clock,
  Download,
  FileText,
  Globe,
  Layers,
  Loader2,
  MoreHorizontal,
  Pencil,
  Pickaxe,
  Play,
  Plus,
  RefreshCw,
  Server,
  Github,
  Share2,
  Smartphone,
  Sparkles,
  AlertCircle,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { DocumentViewer } from "@/components/documents/DocumentViewer";
import { MatchedDomains } from "@/components/domains/MatchedDomains";
import { RepositoryExportDialog } from "@/components/export/RepositoryExportDialog";
import { ShareProjectDialog } from "@/components/export/ShareProjectDialog";
import { ConfirmModal } from "@/components/feedback/ConfirmModal";
import { Modal } from "@/components/feedback/Modal";
import { useToast } from "@/components/feedback/Toast";
import { Spinner } from "@/components/foundation/Spinner";
import GenerationLogs from "@/components/GenerationLogs";
import GenerationProgress from "@/components/GenerationProgress";
import { useGeneration } from "@/context/GenerationContext";
import { downloadSavedDocument } from "@/lib/document-download";
import { readAgentGenerationOptions } from "@/lib/agentPipeline";
import { deriveProjectDocuments } from "@/lib/projectDocumentState";
import { normalizeDomain } from "@/lib/applyDomainChecks";
import { withoutIdeaMashes } from "@/lib/brandDomains";
import type { Domain } from "@/lib/domainDecoration";
import { projectsAPI, type Project, type ProjectDocument } from "@/lib/projects";

import styles from "./page.module.css";

type TabId = "overview" | "documents" | "generation" | "activity";
type ProjectTypeId = "webapp" | "website" | "mobile" | "api" | "other";

interface GenerationStatus {
  jobId?: string;
  status: "idle" | "running" | "completed" | "failed";
  progress: number;
  message?: string;
  error?: string;
}

const PROJECT_TYPES: {
  id: ProjectTypeId;
  label: string;
  icon: React.ReactNode;
}[] = [
  { id: "webapp", label: "Web App", icon: <Layers size={14} /> },
  { id: "website", label: "Website", icon: <Globe size={14} /> },
  { id: "mobile", label: "Mobile App", icon: <Smartphone size={14} /> },
  { id: "api", label: "API / Backend", icon: <Server size={14} /> },
  { id: "other", label: "Other", icon: <Sparkles size={14} /> },
];

/** Content-document titles match the backend document store exactly. */
const CONTENT_AGENT_DOCS: { agentType: string; title: string }[] = [
  { agentType: "business_analysis", title: "Business Analysis" },
  { agentType: "prd", title: "Product Requirements Document" },
  { agentType: "user_stories", title: "User Stories" },
  { agentType: "architecture", title: "System Architecture" },
  { agentType: "database", title: "Database Schema" },
  { agentType: "backend", title: "Backend Architecture" },
  { agentType: "frontend", title: "Frontend Architecture" },
  { agentType: "api", title: "API Specification" },
  { agentType: "security", title: "Security Review" },
  { agentType: "scalability", title: "Scalability Analysis" },
  { agentType: "testing", title: "Testing Strategy" },
  { agentType: "devops", title: "DevOps Pipeline" },
  { agentType: "roadmap", title: "Implementation Roadmap" },
  { agentType: "prompt_generator", title: "AI Coding Prompts" },
];

const TITLE_TO_AGENT: Record<string, string> = {
  "Project Analysis": "analyzer",
  "Validation Report": "validation",
  "Security Architecture": "security",
  ...Object.fromEntries(CONTENT_AGENT_DOCS.map((d) => [d.title, d.agentType])),
};

interface StackSummary {
  frontend?: string;
  backend?: string;
  database?: string;
  auth?: string;
  hosting?: string;
}

interface ProjectDetailsForm {
  industry?: string;
  targetAudience?: string;
  timeframe?: string;
}

function formatShortDate(dateString: string) {
  return new Date(dateString).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatFullDate(dateString: string) {
  return new Date(dateString).toLocaleDateString("en-US", {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function timeAgo(dateString: string) {
  const diff = Date.now() - new Date(dateString).getTime();
  const hours = Math.floor(diff / 3600000);
  if (hours < 1) return "Just now";
  if (hours < 24) return `Updated ${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `Updated ${days}d ago`;
}

function readSavedDomains(value: unknown): Domain[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const domain = normalizeDomain(item);
    return domain ? [domain] : [];
  });
}

export default function ProjectDetailPage() {
  const accountId = useAuth().user?.id;
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const { sessions, startSession, attachProject, cancelSession } = useGeneration();

  const [project, setProject] = useState<Project | null>(null);
  const [documents, setDocuments] = useState<ProjectDocument[]>([]);
  const [documentsLoading, setDocumentsLoading] = useState(true);
  const [documentsFailed, setDocumentsFailed] = useState(false);
  const documentLoadRevision = useRef(0);
  const [generationStatus, setGenerationStatus] = useState<GenerationStatus>({
    status: "idle",
    progress: 0,
  });
  const [loading, setLoading] = useState(true);
  const [documentSearch, setDocumentSearch] = useState("");
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [selectedDocument, setSelectedDocument] =
    useState<ProjectDocument | null>(null);
  const [projectType, setProjectType] = useState<ProjectTypeId>("webapp");
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [factInput, setFactInput] = useState("");
  const [constraintInput, setConstraintInput] = useState("");
  const [facts, setFacts] = useState<string[]>([]);
  const [configSaving, setConfigSaving] = useState(false);

  const [renameOpen, setRenameOpen] = useState(false);
  const [renameValue, setRenameValue] = useState("");
  const [renameSaving, setRenameSaving] = useState(false);

  const [stackOpen, setStackOpen] = useState(false);
  const [stackForm, setStackForm] = useState<StackSummary>({});
  const [stackSaving, setStackSaving] = useState(false);

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailsForm, setDetailsForm] = useState<ProjectDetailsForm>({});
  const [detailsScale, setDetailsScale] = useState<
    "small" | "medium" | "large" | "enterprise"
  >("medium");
  const [detailsSaving, setDetailsSaving] = useState(false);

  const [isCancelling, setIsCancelling] = useState(false);
  const [addDocLoading, setAddDocLoading] = useState<string | null>(null);
  const [regenerateAllConfirmOpen, setRegenerateAllConfirmOpen] = useState(false);
  const [regenerateAfterSaveOpen, setRegenerateAfterSaveOpen] = useState(false);
  const [shareOpen, setShareOpen] = useState(false);
  const [repositoryExportOpen, setRepositoryExportOpen] = useState(false);

  const showToast = (
    title: string,
    variant: "default" | "success" | "error" = "default",
  ) => {
    toast({ title, variant });
  };

  const loadProject = useCallback(async () => {
    try {
      const data = await projectsAPI.getProject(params.id as string);
      const projectData =
        data && typeof data === "object" && "project" in (data as object)
          ? (data as unknown as { project: Project }).project
          : data;
      const normalized: Project = {
        ...projectData,
        name:
          projectData.name ||
          (projectData as Project & { title?: string }).title ||
          "Untitled",
        documentsCount: projectData.documentsCount ?? 0,
        progress: projectData.progress ?? 0,
      };
      setProject(normalized);
      setEditName(normalized.name);
      setEditDescription(normalized.description || "");
      setRenameValue(normalized.name);
      setFacts(normalized.memory?.facts.map((f) => f.content) ?? []);
      setConstraintInput((normalized.memory?.constraints ?? []).join("\n"));
      const tp = normalized.techPreferences || {};
      setStackForm((tp.stackSummary as StackSummary) || {});
      setDetailsForm((tp.details as ProjectDetailsForm) || {});
      setDetailsScale(
        (normalized.scaleTarget as "small" | "medium" | "large" | "enterprise") ||
          "medium",
      );
      setGenerationStatus({
        status:
          normalized.status === "generating"
            ? "running"
            : normalized.status === "completed"
              ? "completed"
              : normalized.status === "failed"
                ? "failed"
                : "idle",
        progress: normalized.progress,
      });
    } catch {
      setProject(null);
      setDocuments([]);
      showToast("Failed to load project", "error");
      router.push("/dashboard");
    } finally {
      setLoading(false);
    }
  }, [params.id, router]);

  const loadDocuments = useCallback(async () => {
    const revision = ++documentLoadRevision.current;
    setDocumentsLoading(true);
    setDocumentsFailed(false);
    try {
      const data = await projectsAPI.getProjectDocuments(params.id as string);
      if (!Array.isArray(data)) throw new Error("Invalid project document response");
      if (revision === documentLoadRevision.current) setDocuments(data);
    } catch {
      if (revision === documentLoadRevision.current) {
        setDocuments([]);
        setDocumentsFailed(true);
      }
    } finally {
      if (revision === documentLoadRevision.current) setDocumentsLoading(false);
    }
  }, [params.id]);

  useEffect(() => {
    if (params.id) {
      setSelectedDocument(null);
      setDocumentSearch("");
      void Promise.all([loadProject(), loadDocuments()]);
    }
    return () => { documentLoadRevision.current++; };
  }, [params.id, loadProject, loadDocuments]);

  useEffect(() => {
    if (params.id) void attachProject(params.id as string);
  }, [params.id, attachProject]);

  const currentSession = sessions[params.id as string];
  useEffect(() => {
    if (!currentSession) return;
    const { jobId, status, progress } = currentSession;
    setGenerationStatus({ jobId, status: status === "cancelled" ? "idle" : status === "queued" ? "running" : status, progress });
    setProject(prev => prev ? { ...prev, status: status === "completed" ? "completed" : status === "failed" ? "failed" : status === "cancelled" ? "draft" : "generating", progress } : prev);
    if (status === "completed" || status === "failed" || status === "cancelled") {
      void loadDocuments();
    }
  }, [currentSession?.jobId, currentSession?.status, currentSession?.progress, loadDocuments]);

  const documentState = useMemo(() => deriveProjectDocuments(
    params.id as string, documents, documentsLoading, documentsFailed,
  ), [params.id, documents, documentsLoading, documentsFailed]);
  const displayDocuments = documentState.documents;
  const documentCount = displayDocuments.length;
  const readyDocumentCount = displayDocuments.filter((doc) => doc.content.trim()).length;
  const documentStatusKnown = documentState.phase === "empty" || documentState.phase === "ready";

  const missingContentDocs = useMemo(() => {
    const presentTitles = new Set(displayDocuments.map((d) => d.title));
    return CONTENT_AGENT_DOCS.filter((d) => !presentTitles.has(d.title));
  }, [displayDocuments]);

  const statusClass = useMemo(() => {
    if (!project) return styles.statusDraft;
    if (project.status === "completed") return styles.statusCompleted;
    if (project.status === "generating") return styles.statusGenerating;
    if (project.status === "failed") return styles.statusFailed;
    return styles.statusDraft;
  }, [project]);

  const statusLabel = useMemo(() => {
    if (!project) return "Draft";
    if (project.status === "completed") return "Completed";
    if (project.status === "generating") return "Generating";
    if (project.status === "failed") return "Failed";
    return "Draft";
  }, [project]);

  const handleStartGeneration = async () => {
    if (!project) return;
    try {
      const genOptions = readAgentGenerationOptions(accountId);
      if (genOptions.configurationError) {
        showToast(genOptions.configurationError, "error");
        return;
      }
      const { jobId } = await projectsAPI.startGeneration(project.id, {
        aiProvider: genOptions.aiProvider,
        aiModel: genOptions.aiModel,
        enabledAgents: genOptions.enabledAgents,
        agentModels: genOptions.agentModels,
        apiKey: genOptions.apiKey,
      });
      startSession({ projectId: project.id, jobId, idea: project.prompt || project.description, title: project.name, enabledAgents: genOptions.enabledAgents, agentModels: genOptions.agentModels as Record<string, string>, skipNaming: true });
      setProject(prev => prev ? { ...prev, status: "generating", progress: 0 } : prev);
      setGenerationStatus({
        jobId,
        status: "running",
        progress: 0,
        message: "Starting generation...",
      });
      showToast("Generation started!", "success");
      setActiveTab("generation");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Failed to start generation", "error");
    }
  };

  const handleRegenerateAll = () => {
    setRegenerateAllConfirmOpen(true);
  };

  const handleRemoveFact = (index: number) => {
    setFacts((prev) => prev.filter((_, i) => i !== index));
  };

  const handleGenerateDocument = async (agentType: string, title: string) => {
    if (!project) return;
    setAddDocLoading(agentType);
    try {
      const genOptions = readAgentGenerationOptions(accountId);
      if (genOptions.configurationError) {
        showToast(genOptions.configurationError, "error");
        return;
      }
      const { jobId } = await projectsAPI.startGeneration(project.id, {
        aiProvider: genOptions.aiProvider,
        aiModel: genOptions.aiModel,
        enabledAgents: [agentType],
        agentModels: genOptions.agentModels,
        apiKey: genOptions.apiKey,
      });
      startSession({ projectId: project.id, jobId, idea: project.prompt || project.description, title: project.name, enabledAgents: [agentType], agentModels: genOptions.agentModels as Record<string, string>, skipNaming: true });
      setProject(prev => prev ? { ...prev, status: "generating", progress: 0 } : prev);
      setGenerationStatus({
        jobId,
        status: "running",
        progress: 0,
        message: `Generating ${title}...`,
      });
      showToast(`Generating ${title}...`, "success");
      setActiveTab("generation");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to start generation",
        "error",
      );
    } finally {
      setAddDocLoading(null);
    }
  };

  const handleDownloadDocument = async (doc: ProjectDocument) => {
    if (!doc.content.trim()) { showToast("Nothing to download yet — generate this document first."); return; }
    try { await downloadSavedDocument(doc.id, doc.title); showToast("Markdown downloaded", "success"); }
    catch (error) { showToast(error instanceof Error ? error.message : "Markdown download failed", "error"); }
  };

  const handleRegenerateDocument = (doc: ProjectDocument) => {
    const agentType = TITLE_TO_AGENT[doc.title];
    if (!agentType) {
      showToast("This document can't be regenerated individually yet.");
      return;
    }
    void handleGenerateDocument(agentType, doc.title);
  };

  const handleSaveName = async () => {
    if (!project) return;
    const trimmed = renameValue.trim();
    if (!trimmed) {
      showToast("Project name can't be empty", "error");
      return;
    }
    setRenameSaving(true);
    try {
      const updated = await projectsAPI.updateProject(project.id, {
        name: trimmed,
      });
      setProject((prev) => (prev ? { ...prev, name: updated.name } : prev));
      setEditName(updated.name);
      setRenameOpen(false);
      showToast("Project renamed", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to rename project",
        "error",
      );
    } finally {
      setRenameSaving(false);
    }
  };

  const handleSaveStack = async () => {
    if (!project) return;
    setStackSaving(true);
    try {
      const techPreferences = {
        ...(project.techPreferences || {}),
        stackSummary: stackForm,
      };
      const updated = await projectsAPI.updateProject(project.id, {
        techPreferences,
      });
      setProject((prev) =>
        prev ? { ...prev, techPreferences: updated.techPreferences } : prev,
      );
      setStackOpen(false);
      showToast("Tech stack updated", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save tech stack",
        "error",
      );
    } finally {
      setStackSaving(false);
    }
  };

  const handleSaveDetails = async () => {
    if (!project) return;
    setDetailsSaving(true);
    try {
      const techPreferences = {
        ...(project.techPreferences || {}),
        details: detailsForm,
      };
      const updated = await projectsAPI.updateProject(project.id, {
        techPreferences,
        scaleTarget: detailsScale,
      });
      setProject((prev) =>
        prev
          ? {
              ...prev,
              techPreferences: updated.techPreferences,
              scaleTarget: updated.scaleTarget,
            }
          : prev,
      );
      setDetailsOpen(false);
      showToast("Project details updated", "success");
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save details",
        "error",
      );
    } finally {
      setDetailsSaving(false);
    }
  };

  const handleSaveConfig = async () => {
    if (!project) return;
    const trimmedName = editName.trim();
    if (!trimmedName) {
      showToast("Project name can't be empty", "error");
      return;
    }
    setConfigSaving(true);
    try {
      const updated = await projectsAPI.updateProject(project.id, {
        name: trimmedName,
        description: editDescription.trim(),
      });
      await projectsAPI.updateMemory(project.id, {
        facts: facts.map((content, i) => ({
          id: `local-${i}-${Date.now()}`,
          content,
          tags: [] as string[],
          createdAt: Date.now(),
        })),
        constraints: constraintInput
          .split("\n")
          .map((c) => c.trim())
          .filter(Boolean),
        stack: project.memory?.stack ?? [],
      });
      setProject((prev) =>
        prev
          ? { ...prev, name: updated.name, description: updated.description }
          : prev,
      );
      setRenameValue(updated.name);
      showToast("Project details saved", "success");
      setRegenerateAfterSaveOpen(true);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : "Failed to save changes",
        "error",
      );
    } finally {
      setConfigSaving(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.loading}>
        <Spinner size="lg" label="Loading project..." />
      </div>
    );
  }

  if (!project) {
    return (
      <div className={styles.error}>
        <AlertCircle size={32} />
        <p>Project not found</p>
        <Link href="/dashboard" className={styles.primaryBtn}>
          Back to Dashboard
        </Link>
      </div>
    );
  }

  const savedDomains = readSavedDomains(project.techPreferences?.suggestedDomains);
  const workspaceDomains = withoutIdeaMashes(
    savedDomains.length > 0 ? savedDomains : sessions[project.id]?.domains ?? [],
    project.prompt || project.description || "",
  );

  return (
    <div className={styles.page}>
      <Link href="/dashboard" className={styles.backLink}>
        <ArrowLeft size={15} />
        Back to Projects
      </Link>

      <motion.section
        className={styles.headerCard}
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
      >
        <div className={styles.headerTop}>
          <div className={styles.headerMain}>
            <div className={styles.projectIcon}>
              <Pickaxe size={28} strokeWidth={1.75} />
            </div>
            <div className={styles.headerInfo}>
              <div className={styles.titleRow}>
                <h1 className={styles.title}>{project.name}</h1>
                <button
                  type="button"
                  className={styles.editBtn}
                  aria-label="Edit project name"
                  onClick={() => {
                    setRenameValue(project.name);
                    setRenameOpen(true);
                  }}
                >
                  <Pencil size={13} />
                </button>
              </div>
              <span className={styles.templateTag}>
                Template: {projectType === "webapp" ? "Web Application" : "Custom Blueprint"}
              </span>
              <p className={styles.description}>
                {project.description ||
                  "A complete planning blueprint generated by PromptForge agents."}
              </p>
              <div className={styles.metaRow}>
                <span className={`${styles.statusBadge} ${statusClass}`}>
                  {project.status === "generating" ? (
                    <Loader2 size={12} className={styles.spin} />
                  ) : (
                    <CheckCircle2 size={12} />
                  )}
                  {statusLabel}
                </span>
                <span className={styles.metaChip}>
                  <Clock size={13} />
                  Updated {formatShortDate(project.updatedAt)}
                </span>
                <span className={styles.metaChip}>
                  <FileText size={13} />
                  {documentState.phase === "loading" ? "Loading documents…" : documentState.phase === "error" ? "Documents unavailable" : `${documentCount} Documents`}
                </span>
              </div>
            </div>
          </div>

          <div className={styles.headerActions}>
            <button
              type="button"
              className={styles.outlineBtn}
              onClick={() => setShareOpen(true)}
              disabled={!documentStatusKnown || !readyDocumentCount}
            >
              <Share2 size={14} />
              Share
            </button>
            <button
              type="button"
              className={styles.outlineBtn}
              onClick={() => setRepositoryExportOpen(true)}
            >
              <Github size={14} />
              Export to GitHub
            </button>
            <button
              type="button"
              className={styles.primaryBtn}
              disabled={!documentStatusKnown || project.status === "generating"}
              onClick={documentCount ? handleRegenerateAll : () => void handleStartGeneration()}
            >
              <Sparkles size={14} />
              {documentCount ? "Regenerate All" : "Generate Blueprint"}
            </button>
          </div>
        </div>
      </motion.section>

      <nav className={styles.tabs} aria-label="Project sections">
        {(
          [
            { id: "overview", label: "Overview" },
            { id: "documents", label: documentStatusKnown ? `Documents (${documentCount})` : "Documents" },
            { id: "generation", label: "Generation History" },
            { id: "activity", label: "Activity" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`${styles.tab} ${activeTab === tab.id ? styles.tabActive : ""}`}
            aria-pressed={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.label}
            {activeTab === tab.id && (
              <motion.span
                layoutId="projectTabIndicator"
                className={styles.tabIndicator}
              />
            )}
          </button>
        ))}
      </nav>

      {activeTab === "overview" && (
        <>
          <div className={styles.overviewGrid}>
            <article className={styles.infoCard}>
              <h3 className={styles.cardTitle}>Project Type</h3>
              <select
                className={styles.selectField}
                value={projectType}
                onChange={(e) => setProjectType(e.target.value as ProjectTypeId)}
              >
                <option value="webapp">Web Application</option>
                <option value="website">Website</option>
                <option value="mobile">Mobile App</option>
                <option value="api">API / Backend</option>
                <option value="other">Other</option>
              </select>
              <div className={styles.typeGrid}>
                {PROJECT_TYPES.map((type) => (
                  <button
                    key={type.id}
                    type="button"
                    className={`${styles.typeOption} ${
                      projectType === type.id ? styles.typeOptionActive : ""
                    }`}
                    onClick={() => setProjectType(type.id)}
                  >
                    <span className={styles.typeIcon}>{type.icon}</span>
                    {type.label}
                  </button>
                ))}
              </div>
            </article>

            <article className={styles.infoCard}>
              <h3 className={styles.cardTitle}>Tech Stack Summary</h3>
              <div className={styles.kvList}>
                <div className={styles.kvRow}>
                  <span className={styles.kvLabel}>Frontend:</span>
                  <span className={styles.kvValue}>
                    {stackForm.frontend || "Next.js / React"}
                  </span>
                </div>
                <div className={styles.kvRow}>
                  <span className={styles.kvLabel}>Backend:</span>
                  <span className={styles.kvValue}>
                    {stackForm.backend || "Node.js"}
                  </span>
                </div>
                <div className={styles.kvRow}>
                  <span className={styles.kvLabel}>Database:</span>
                  <span className={styles.kvValue}>
                    {stackForm.database || "PostgreSQL"}
                  </span>
                </div>
                <div className={styles.kvRow}>
                  <span className={styles.kvLabel}>Auth:</span>
                  <span className={styles.kvValue}>
                    {stackForm.auth || "JWT / OAuth"}
                  </span>
                </div>
                <div className={styles.kvRow}>
                  <span className={styles.kvLabel}>Hosting:</span>
                  <span className={styles.kvValue}>
                    {stackForm.hosting || "Vercel / AWS"}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className={styles.cardFooterBtn}
                onClick={() => setStackOpen(true)}
              >
                Edit Stack
              </button>
            </article>

            <article className={styles.infoCard}>
              <h3 className={styles.cardTitle}>Project Details</h3>
              <div className={styles.kvList}>
                <div className={styles.kvRow}>
                  <span className={styles.kvLabel}>Industry:</span>
                  <span className={styles.kvValue}>
                    {detailsForm.industry || "Technology"}
                  </span>
                </div>
                <div className={styles.kvRow}>
                  <span className={styles.kvLabel}>Target Audience:</span>
                  <span className={styles.kvValue}>
                    {detailsForm.targetAudience || "Developers"}
                  </span>
                </div>
                <div className={styles.kvRow}>
                  <span className={styles.kvLabel}>Scale:</span>
                  <span className={styles.kvValue}>
                    {project.scaleTarget || "Medium"}
                  </span>
                </div>
                <div className={styles.kvRow}>
                  <span className={styles.kvLabel}>Timeframe:</span>
                  <span className={styles.kvValue}>
                    {detailsForm.timeframe || "3–6 months"}
                  </span>
                </div>
                <div className={styles.kvRow}>
                  <span className={styles.kvLabel}>Created:</span>
                  <span className={styles.kvValue}>
                    {formatShortDate(project.createdAt)}
                  </span>
                </div>
              </div>
              <button
                type="button"
                className={styles.cardFooterBtn}
                onClick={() => setDetailsOpen(true)}
              >
                Edit Details
              </button>
            </article>

            <article className={styles.infoCard}>
              <h3 className={styles.cardTitle}>Project Status</h3>
              <div className={styles.statusCardBody}>
                <div className={styles.statusIconWrap}>
                  {project.status === "generating" ? (
                    <Loader2 size={24} className={styles.spin} />
                  ) : (
                    <CheckCircle2 size={24} />
                  )}
                </div>
                <span className={styles.statusLabel}>{statusLabel}</span>
                <div className={styles.statusStats}>
                  <div className={styles.kvRow}>
                    <span className={styles.kvLabel}>Total Documents:</span>
                    <span className={styles.kvValue}>{documentStatusKnown ? documentCount : "—"}</span>
                  </div>
                  <div className={styles.kvRow}>
                    <span className={styles.kvLabel}>Last Generated:</span>
                    <span className={styles.kvValue}>
                      {project.lastGeneratedAt
                        ? formatShortDate(project.lastGeneratedAt)
                        : formatShortDate(project.updatedAt)}
                    </span>
                  </div>
                  <div className={styles.kvRow}>
                    <span className={styles.kvLabel}>Progress:</span>
                    <span className={styles.kvValue}>{project.progress}%</span>
                  </div>
                </div>
              </div>
            </article>
          </div>

          <div className={styles.bottomGrid}>
            <section className={styles.documentsCard}>
              <div className={styles.documentsHeader}>
                <h2>{documentStatusKnown ? `Documents (${documentCount})` : "Documents"}</h2>
                {documentStatusKnown && documentCount > 0 && (
                  <button
                    type="button"
                    className={styles.regenSelectedBtn}
                    disabled={project.status === "generating"}
                    onClick={handleRegenerateAll}
                  >
                    <RefreshCw size={12} />
                    Regenerate All
                  </button>
                )}
              </div>
              {documentState.phase === "loading" ? (
                <p role="status" className={styles.emptyState}>Loading project documents…</p>
              ) : documentState.phase === "error" ? (
                <div className={styles.emptyState} role="alert">
                  <p>Could not load project documents.</p>
                  <button type="button" className={styles.outlineSmallBtn} onClick={() => void loadDocuments()}>Try again</button>
                </div>
              ) : documentState.phase === "empty" ? (
                <div className={styles.emptyState}>
                  <FileText size={24} />
                  <p>No documents generated yet. Your selected planning documents will appear here after generation.</p>
                </div>
              ) : (
              <ul className={styles.docList}>
                {displayDocuments.slice(0, 6).map((doc) => (
                  <li key={doc.id}>
                    <div className={styles.docRow}>
                      <span className={styles.docIcon}>
                        <FileText size={15} />
                      </span>
                      <div className={styles.docInfo}>
                        <span className={styles.docTitle}>{doc.title}</span>
                        <div className={styles.docMeta}>
                          <span className={styles.docBadge}>{doc.content.trim() ? "Completed" : "Empty"}</span>
                          <span className={styles.docTime}>
                            {timeAgo(doc.updatedAt)}
                          </span>
                        </div>
                      </div>
                      <div className={styles.docActions}>
                        <button
                          type="button"
                          className={styles.iconAction}
                          aria-label={`Regenerate ${doc.title}`}
                          disabled={addDocLoading !== null || project.status === "generating"}
                          onClick={() => handleRegenerateDocument(doc)}
                        >
                          {addDocLoading === TITLE_TO_AGENT[doc.title] ? (
                            <Loader2 size={14} className={styles.spin} />
                          ) : (
                            <RefreshCw size={14} />
                          )}
                        </button>
                        <button
                          type="button"
                          className={styles.iconAction}
                          aria-label={`Download ${doc.title} as Markdown`} title="Download Markdown"
                          disabled={!doc.content.trim()}
                          onClick={() => void handleDownloadDocument(doc)}
                        >
                          <Download size={14} />
                        </button>
                        <button
                          type="button"
                          className={styles.iconAction}
                          aria-label={`More actions for ${doc.title}`}
                          onClick={() => setSelectedDocument(doc)}
                        >
                          <MoreHorizontal size={14} />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              )}
              {documentState.phase === "ready" && (
                <button
                  type="button"
                  className={styles.viewAllLink}
                  onClick={() => setActiveTab("documents")}
                >
                  View all documents
                  <ArrowRight size={13} />
                </button>
              )}
            </section>

            <section className={styles.configCard}>
              <div className={styles.configHeader}>
                <Brain size={16} />
                <h2>Project Configuration</h2>
              </div>
              <p className={styles.configHint}>
                Facts and constraints survive across generations — agents must
                honor them.
              </p>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel} htmlFor="project-name">
                  Project Name
                </label>
                <input
                  id="project-name"
                  className={styles.textInput}
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel} htmlFor="project-desc">
                  Description
                </label>
                <textarea
                  id="project-desc"
                  className={styles.textArea}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                />
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel} htmlFor="remember-fact">
                  Remember a fact
                </label>
                <input
                  id="remember-fact"
                  className={styles.textInput}
                  value={factInput}
                  onChange={(e) => setFactInput(e.target.value)}
                  placeholder='e.g. "We deploy via docker-compose on Fly.io"'
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      const value = factInput.trim();
                      if (!value) return;
                      setFacts((prev) => [...prev, value]);
                      setFactInput("");
                    }
                  }}
                />
                {facts.length > 0 && (
                  <ul className={styles.memoryList}>
                    {facts.map((fact, index) => (
                      <li key={`${fact}-${index}`} className={styles.memoryItem}>
                        <span>{fact}</span>
                        <button
                          type="button"
                          className={styles.removeBtn}
                          onClick={() => handleRemoveFact(index)}
                          aria-label="Remove fact"
                        >
                          <Trash2 size={13} />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel} htmlFor="constraints">
                  Add constraints (one per line)
                </label>
                <textarea
                  id="constraints"
                  className={styles.textArea}
                  value={constraintInput}
                  onChange={(e) => setConstraintInput(e.target.value)}
                  placeholder={"No Redis\nMust support SSO\nShip MVP in 4 weeks"}
                  rows={3}
                />
              </div>

              <button
                type="button"
                className={styles.saveBtn}
                disabled={configSaving}
                onClick={() => void handleSaveConfig()}
              >
                {configSaving
                  ? "Saving..."
                  : "Save Changes & Regenerate Affected Documents"}
              </button>
            </section>
          </div>

          {documentState.phase === "ready" && missingContentDocs.length > 0 && (
            <section className={styles.documentsCard}>
              <div className={styles.documentsHeader}>
                <h2>Add More Documents</h2>
                <span className={styles.metaChip}>
                  {missingContentDocs.length} available
                </span>
              </div>
              <p className={styles.configHint}>
                Generate additional planning documents for this project.
                Already-generated documents are reused as context, not
                overwritten.
              </p>
              <ul className={styles.docList}>
                {missingContentDocs.map((doc) => (
                  <li key={doc.agentType}>
                    <div className={styles.docRow}>
                      <span className={styles.docIcon}>
                        <FileText size={15} />
                      </span>
                      <div className={styles.docInfo}>
                        <span className={styles.docTitle}>{doc.title}</span>
                        <span className={styles.docTime}>
                          Not generated yet
                        </span>
                      </div>
                      <div className={styles.docActions}>
                        <button
                          type="button"
                          className={styles.outlineSmallBtn}
                          disabled={addDocLoading !== null}
                          onClick={() =>
                            void handleGenerateDocument(
                              doc.agentType,
                              doc.title,
                            )
                          }
                        >
                          {addDocLoading === doc.agentType ? (
                            <Loader2 size={13} className={styles.spin} />
                          ) : (
                            <Plus size={13} />
                          )}
                          <span>
                            {addDocLoading === doc.agentType
                              ? "Generating..."
                              : "Generate"}
                          </span>
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <MatchedDomains domains={workspaceDomains} />
        </>
      )}

      {activeTab === "documents" && (
        <section className={styles.panelCard}>
          {documentState.phase === "loading" ? (
            <p className={styles.emptyState} role="status">Loading project documents…</p>
          ) : documentState.phase === "error" ? (
            <div className={styles.emptyState} role="alert">
              <h3>Could not load project documents</h3>
              <button type="button" className={styles.outlineSmallBtn} onClick={() => void loadDocuments()}>Try again</button>
            </div>
          ) : documentState.phase === "empty" ? (
            <div className={styles.emptyState}>
              <FileText size={32} />
              <h3>No documents yet</h3>
              <p>Generate your project to create documents.</p>
              <button
                type="button"
                className={styles.primaryBtn}
                disabled={project.status === "generating"}
                onClick={() => void handleStartGeneration()}
              >
                <Play size={14} />
                Generate Blueprint
              </button>
            </div>
          ) : (
            <>
            <div className={styles.documentLibraryToolbar}><div><h2>Document library</h2><p>{displayDocuments.length} documents</p></div><input aria-label="Search project documents" placeholder="Find a document…" value={documentSearch} onChange={e => setDocumentSearch(e.target.value)}/></div>
            <div className={styles.documentsGrid}>
              {displayDocuments.filter(doc => doc.title.toLowerCase().includes(documentSearch.toLowerCase())).map((doc) => (
                <article key={doc.id} className={styles.docCard}>
                  <h3 className={styles.docCardTitle}><FileText size={18}/> {doc.title}</h3>
                  <div className={styles.docMeta}>
                    <span className={styles.docBadge}>{doc.content.trim() ? "Completed" : "Empty"}</span>
                    <span className={styles.docTime}>
                      {timeAgo(doc.updatedAt)}
                    </span>
                  </div>
                  <button
                    type="button"
                    className={styles.viewDocBtn}
                    onClick={() => setSelectedDocument(doc)}
                  >
                    View Document
                  </button>
                </article>
              ))}
            </div>
            {!displayDocuments.some(doc => doc.title.toLowerCase().includes(documentSearch.toLowerCase())) && <p role="status" className={styles.emptyState}>No matching documents.</p>}
            </>
          )}
        </section>
      )}

      {activeTab === "generation" && (
        <section className={styles.panelCard}>
          {generationStatus.jobId && project.status === "generating" ? (
            <>
            {currentSession?.jobId && <button type="button" className={styles.outlineSmallBtn} disabled={isCancelling}
              onClick={() => {
                setIsCancelling(true);
                void cancelSession(project.id).catch(() => showToast("Could not stop generation", "error")).finally(() => setIsCancelling(false));
              }}>{isCancelling ? "Stopping…" : "Stop generation"}</button>}
            <GenerationProgress
              jobId={generationStatus.jobId}
              onOpenDocument={(doc) => {
                if (doc.status !== "ready" || !doc.content) return;
                const saved = displayDocuments.find(item => item.id === doc.id);
                setSelectedDocument(saved ?? { id: doc.id, projectId: project.id, title: doc.title, documentType: doc.documentType, content: doc.content, version: 1, isActive: true, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() });
              }}
              onComplete={() =>
                setGenerationStatus((prev) => ({
                  ...prev,
                  status: "completed",
                  progress: 100,
                }))
              }
              onError={(error) =>
                setGenerationStatus((prev) => ({
                  ...prev,
                  status: "failed",
                  error,
                }))
              }
            />
            </>
          ) : generationStatus.jobId ? (
            <GenerationLogs jobId={generationStatus.jobId} />
          ) : (
            <div className={styles.emptyState}>
              <Play size={32} />
              <h3>No generation history</h3>
              <p>Start a generation to see progress and logs here.</p>
              <button
                type="button"
                className={styles.primaryBtn}
                disabled={project.status === "generating"}
                onClick={() => void handleStartGeneration()}
              >
                <Sparkles size={14} />
                Start Generation
              </button>
            </div>
          )}
        </section>
      )}

      {activeTab === "activity" && (
        <section className={styles.panelCard}>
          <ul className={styles.activityList}>
            <li className={styles.activityItem}>
              <span className={styles.activityDot} />
              <div className={styles.activityBody}>
                <div className={styles.activityTitle}>Project created</div>
                <div className={styles.activitySub}>
                  Blueprint workspace initialized for {project.name}
                </div>
              </div>
              <span className={styles.activityTime}>
                {formatFullDate(project.createdAt)}
              </span>
            </li>
            {documentState.phase === "ready" && readyDocumentCount > 0 && (
            <li className={styles.activityItem}>
              <span className={styles.activityDot} />
              <div className={styles.activityBody}>
                <div className={styles.activityTitle}>Documents generated</div>
                <div className={styles.activitySub}>
                  {readyDocumentCount} planning documents are ready to review
                </div>
              </div>
              <span className={styles.activityTime}>
                {formatFullDate(project.updatedAt)}
              </span>
            </li>
            )}
            <li className={styles.activityItem}>
              <span className={styles.activityDot} />
              <div className={styles.activityBody}>
                <div className={styles.activityTitle}>Status updated</div>
                <div className={styles.activitySub}>
                  Project marked as {statusLabel.toLowerCase()}
                </div>
              </div>
              <span className={styles.activityTime}>
                {formatFullDate(project.updatedAt)}
              </span>
            </li>
          </ul>
        </section>
      )}

      {selectedDocument && (
        <DocumentViewer
          document={selectedDocument}
          isOpen={selectedDocument !== null}
          onClose={() => setSelectedDocument(null)}
          onSave={async (content) => {
            const updated = await projectsAPI.updateDocument(
              selectedDocument.id,
              { content },
            );
            setSelectedDocument(updated);
            setDocuments((prev) =>
              prev.map((d) => (d.id === updated.id ? updated : d)),
            );
          }}
          onRestore={(restored) => {
            setSelectedDocument(restored);
            void loadDocuments();
          }}
        />
      )}

      <Modal
        isOpen={renameOpen}
        onClose={() => setRenameOpen(false)}
        title="Rename Project"
        footer={
          <>
            <button
              type="button"
              className={styles.outlineSmallBtn}
              onClick={() => setRenameOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className={styles.addBtn}
              disabled={renameSaving}
              onClick={() => void handleSaveName()}
            >
              {renameSaving ? "Saving..." : "Save"}
            </button>
          </>
        }
      >
        <div className={styles.modalFieldWrap}>
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel} htmlFor="rename-input">
              Project Name
            </label>
            <input
              id="rename-input"
              className={styles.textInput}
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") void handleSaveName();
              }}
              autoFocus
            />
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={stackOpen}
        onClose={() => setStackOpen(false)}
        title="Edit Tech Stack"
        description="Shown on the project overview. Doesn't change what agents generate."
        footer={
          <>
            <button
              type="button"
              className={styles.outlineSmallBtn}
              onClick={() => setStackOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className={styles.addBtn}
              disabled={stackSaving}
              onClick={() => void handleSaveStack()}
            >
              {stackSaving ? "Saving..." : "Save"}
            </button>
          </>
        }
      >
        <div className={styles.modalFieldWrap}>
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel} htmlFor="stack-frontend">
              Frontend
            </label>
            <input
              id="stack-frontend"
              className={styles.textInput}
              value={stackForm.frontend || ""}
              onChange={(e) =>
                setStackForm((prev) => ({ ...prev, frontend: e.target.value }))
              }
              placeholder="Next.js / React"
            />
          </div>
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel} htmlFor="stack-backend">
              Backend
            </label>
            <input
              id="stack-backend"
              className={styles.textInput}
              value={stackForm.backend || ""}
              onChange={(e) =>
                setStackForm((prev) => ({ ...prev, backend: e.target.value }))
              }
              placeholder="Node.js"
            />
          </div>
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel} htmlFor="stack-database">
              Database
            </label>
            <input
              id="stack-database"
              className={styles.textInput}
              value={stackForm.database || ""}
              onChange={(e) =>
                setStackForm((prev) => ({ ...prev, database: e.target.value }))
              }
              placeholder="PostgreSQL"
            />
          </div>
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel} htmlFor="stack-auth">
              Auth
            </label>
            <input
              id="stack-auth"
              className={styles.textInput}
              value={stackForm.auth || ""}
              onChange={(e) =>
                setStackForm((prev) => ({ ...prev, auth: e.target.value }))
              }
              placeholder="JWT / OAuth"
            />
          </div>
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel} htmlFor="stack-hosting">
              Hosting
            </label>
            <input
              id="stack-hosting"
              className={styles.textInput}
              value={stackForm.hosting || ""}
              onChange={(e) =>
                setStackForm((prev) => ({ ...prev, hosting: e.target.value }))
              }
              placeholder="Vercel / AWS"
            />
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        title="Edit Project Details"
        footer={
          <>
            <button
              type="button"
              className={styles.outlineSmallBtn}
              onClick={() => setDetailsOpen(false)}
            >
              Cancel
            </button>
            <button
              type="button"
              className={styles.addBtn}
              disabled={detailsSaving}
              onClick={() => void handleSaveDetails()}
            >
              {detailsSaving ? "Saving..." : "Save"}
            </button>
          </>
        }
      >
        <div className={styles.modalFieldWrap}>
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel} htmlFor="details-industry">
              Industry
            </label>
            <input
              id="details-industry"
              className={styles.textInput}
              value={detailsForm.industry || ""}
              onChange={(e) =>
                setDetailsForm((prev) => ({ ...prev, industry: e.target.value }))
              }
              placeholder="Technology"
            />
          </div>
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel} htmlFor="details-audience">
              Target Audience
            </label>
            <input
              id="details-audience"
              className={styles.textInput}
              value={detailsForm.targetAudience || ""}
              onChange={(e) =>
                setDetailsForm((prev) => ({
                  ...prev,
                  targetAudience: e.target.value,
                }))
              }
              placeholder="Developers"
            />
          </div>
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel} htmlFor="details-scale">
              Scale
            </label>
            <select
              id="details-scale"
              className={styles.selectField}
              value={detailsScale}
              onChange={(e) =>
                setDetailsScale(
                  e.target.value as "small" | "medium" | "large" | "enterprise",
                )
              }
            >
              <option value="small">Small (MVP / Prototype)</option>
              <option value="medium">Medium (Startup)</option>
              <option value="large">Large (Growth)</option>
              <option value="enterprise">Enterprise</option>
            </select>
          </div>
          <div className={styles.fieldGroup}>
            <label className={styles.fieldLabel} htmlFor="details-timeframe">
              Timeframe
            </label>
            <input
              id="details-timeframe"
              className={styles.textInput}
              value={detailsForm.timeframe || ""}
              onChange={(e) =>
                setDetailsForm((prev) => ({ ...prev, timeframe: e.target.value }))
              }
              placeholder="3–6 months"
            />
          </div>
        </div>
      </Modal>

      <ConfirmModal
        isOpen={regenerateAllConfirmOpen}
        title="Regenerate All Documents"
        description="This re-runs the configured agents and creates new document versions. Documents from switched-off agents are retained."
        confirmLabel="Regenerate All"
        variant="danger"
        onConfirm={() => void handleStartGeneration()}
        onCancel={() => setRegenerateAllConfirmOpen(false)}
      />

      <ConfirmModal
        isOpen={regenerateAfterSaveOpen}
        title="Regenerate Documents?"
        description="Regenerate documents with these updated details now?"
        confirmLabel="Regenerate"
        onConfirm={() => void handleStartGeneration()}
        onCancel={() => setRegenerateAfterSaveOpen(false)}
      />

      {shareOpen && <ShareProjectDialog projectId={project.id} projectName={project.name} onClose={() => setShareOpen(false)} />}
      <RepositoryExportDialog
        isOpen={repositoryExportOpen}
        onClose={() => setRepositoryExportOpen(false)}
        projectId={project.id}
        projectName={project.name}
      />
    </div>
  );
}
