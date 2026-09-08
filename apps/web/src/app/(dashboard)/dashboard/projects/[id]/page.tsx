"use client";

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
  RefreshCw,
  Server,
  Share2,
  Smartphone,
  Sparkles,
  AlertCircle,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import React, { useCallback, useEffect, useMemo, useState } from "react";

import { DocumentViewer } from "@/components/documents/DocumentViewer";
import { useToast } from "@/components/feedback/Toast";
import { Spinner } from "@/components/foundation/Spinner";
import GenerationLogs from "@/components/GenerationLogs";
import GenerationProgress from "@/components/GenerationProgress";
import { readAgentGenerationOptions } from "@/lib/agentPipeline";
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

const DEFAULT_DOCUMENTS = [
  "PRD",
  "System Architecture",
  "Database Schema",
  "API Specification",
  "Frontend Blueprint",
  "Backend Blueprint",
  "Security Review",
  "Testing Strategy",
  "DevOps Pipeline",
  "Scalability Plan",
  "Cursor Prompts",
];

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

export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();

  const [project, setProject] = useState<Project | null>(null);
  const [documents, setDocuments] = useState<ProjectDocument[]>([]);
  const [generationStatus, setGenerationStatus] = useState<GenerationStatus>({
    status: "idle",
    progress: 0,
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<TabId>("overview");
  const [selectedDocument, setSelectedDocument] =
    useState<ProjectDocument | null>(null);
  const [projectType, setProjectType] = useState<ProjectTypeId>("webapp");
  const [editName, setEditName] = useState("");
  const [editDescription, setEditDescription] = useState("");
  const [factInput, setFactInput] = useState("");
  const [constraintInput, setConstraintInput] = useState("");
  const [facts, setFacts] = useState<string[]>([]);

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
      setFacts(normalized.memory?.facts.map((f) => f.content) ?? []);
      setConstraintInput((normalized.memory?.constraints ?? []).join("\n"));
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
      try {
        const saved =
          typeof window !== "undefined"
            ? localStorage.getItem("promptforge_projects")
            : null;
        if (saved) {
          const list = JSON.parse(saved) as {
            id: string;
            title?: string;
            name?: string;
            description?: string;
            status?: "draft" | "generating" | "completed" | "failed";
            progress?: number;
            createdAt?: string;
            updatedAt?: string;
            documents?: {
              id: string;
              title: string;
              content: string;
              status?: string;
            }[];
          }[];
          const found = list.find((p) => p.id === params.id);
          if (found) {
            const localProject: Project = {
              id: found.id,
              userId: "local",
              name: found.title || found.name || "Untitled",
              description: found.description || "",
              status: found.status || "completed",
              progress: found.progress ?? 100,
              createdAt: found.createdAt || new Date().toISOString(),
              updatedAt: found.updatedAt || new Date().toISOString(),
              documentsCount: found.documents?.length || 0,
            };
            setProject(localProject);
            setEditName(localProject.name);
            setEditDescription(localProject.description);
            setFacts([]);
            setConstraintInput("");
            setGenerationStatus({
              status:
                found.status === "generating" ? "running" : "completed",
              progress: found.progress ?? 100,
            });
            return;
          }
        }
      } catch {
        // ignore
      }
      showToast("Failed to load project", "error");
      router.push("/dashboard");
    } finally {
      setLoading(false);
    }
  }, [params.id, router]);

  const loadDocuments = useCallback(async () => {
    try {
      const data = await projectsAPI.getProjectDocuments(params.id as string);
      if (Array.isArray(data) && data.length > 0) {
        setDocuments(data);
        return;
      }
    } catch {
      // fallback
    }

    try {
      const saved =
        typeof window !== "undefined"
          ? localStorage.getItem("promptforge_projects")
          : null;
      if (saved) {
        const list = JSON.parse(saved) as {
          id: string;
          documents?: {
            id: string;
            title: string;
            content: string;
            status?: string;
          }[];
        }[];
        const found = list.find((p) => p.id === params.id);
        if (found?.documents) {
          const mapped: ProjectDocument[] = found.documents.map((d, index) => ({
            id: d.id || `doc_${index}`,
            projectId: params.id as string,
            documentType: d.id,
            title: d.title,
            content: d.content,
            version: 1,
            isActive: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          }));
          setDocuments(mapped);
        }
      }
    } catch {
      // ignore
    }
  }, [params.id]);

  useEffect(() => {
    if (params.id) {
      void Promise.all([loadProject(), loadDocuments()]);
    }
  }, [params.id, loadProject, loadDocuments]);

  const displayDocuments = useMemo(() => {
    if (documents.length > 0) return documents;
    return DEFAULT_DOCUMENTS.map((title, index) => ({
      id: `placeholder_${index}`,
      projectId: params.id as string,
      documentType: title.toLowerCase().replace(/\s+/g, "_"),
      title,
      content: "",
      version: 1,
      isActive: true,
      createdAt: project?.updatedAt || new Date().toISOString(),
      updatedAt: project?.updatedAt || new Date().toISOString(),
    }));
  }, [documents, params.id, project?.updatedAt]);

  const documentCount = documents.length || displayDocuments.length;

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
      const genOptions = readAgentGenerationOptions();
      if (!genOptions.apiKey) {
        showToast(
          "Add your EvoMap API key on Agents / API before generating.",
          "error",
        );
        return;
      }
      const { jobId } = await projectsAPI.startGeneration(project.id, {
        aiProvider: genOptions.aiProvider,
        aiModel: genOptions.aiModel,
        enabledAgents: genOptions.enabledAgents,
        agentModels: genOptions.agentModels,
        apiKey: genOptions.apiKey,
      });
      setGenerationStatus({
        jobId,
        status: "running",
        progress: 0,
        message: "Starting generation...",
      });
      showToast("Generation started!", "success");
      setActiveTab("generation");
    } catch {
      showToast("Failed to start generation", "error");
    }
  };

  const handleRegenerateAll = () => {
    if (!confirm("Regenerate all documents for this project?")) return;
    void handleStartGeneration();
  };

  const handleRemoveFact = (index: number) => {
    setFacts((prev) => prev.filter((_, i) => i !== index));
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
                <button type="button" className={styles.editBtn} aria-label="Edit project name">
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
                  {documentCount} Documents
                </span>
              </div>
            </div>
          </div>

          <div className={styles.headerActions}>
            <button
              type="button"
              className={styles.outlineBtn}
              onClick={() => showToast("Share feature coming soon")}
            >
              <Share2 size={14} />
              Share
            </button>
            <button
              type="button"
              className={styles.outlineBtn}
              onClick={() => showToast("Export feature coming soon")}
            >
              <Download size={14} />
              Export
            </button>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={handleRegenerateAll}
            >
              <Sparkles size={14} />
              Regenerate All
            </button>
          </div>
        </div>
      </motion.section>

      <nav className={styles.tabs} aria-label="Project sections">
        {(
          [
            { id: "overview", label: "Overview" },
            { id: "documents", label: `Documents (${documentCount})` },
            { id: "generation", label: "Generation History" },
            { id: "activity", label: "Activity" },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            className={`${styles.tab} ${activeTab === tab.id ? styles.tabActive : ""}`}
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
                  <span className={styles.kvValue}>Next.js / React</span>
                </div>
                <div className={styles.kvRow}>
                  <span className={styles.kvLabel}>Backend:</span>
                  <span className={styles.kvValue}>Node.js</span>
                </div>
                <div className={styles.kvRow}>
                  <span className={styles.kvLabel}>Database:</span>
                  <span className={styles.kvValue}>PostgreSQL</span>
                </div>
                <div className={styles.kvRow}>
                  <span className={styles.kvLabel}>Auth:</span>
                  <span className={styles.kvValue}>JWT / OAuth</span>
                </div>
                <div className={styles.kvRow}>
                  <span className={styles.kvLabel}>Hosting:</span>
                  <span className={styles.kvValue}>Vercel / AWS</span>
                </div>
              </div>
              <button type="button" className={styles.cardFooterBtn}>
                Edit Stack
              </button>
            </article>

            <article className={styles.infoCard}>
              <h3 className={styles.cardTitle}>Project Details</h3>
              <div className={styles.kvList}>
                <div className={styles.kvRow}>
                  <span className={styles.kvLabel}>Industry:</span>
                  <span className={styles.kvValue}>Technology</span>
                </div>
                <div className={styles.kvRow}>
                  <span className={styles.kvLabel}>Target Audience:</span>
                  <span className={styles.kvValue}>Developers</span>
                </div>
                <div className={styles.kvRow}>
                  <span className={styles.kvLabel}>Scale:</span>
                  <span className={styles.kvValue}>
                    {project.scaleTarget || "Medium"}
                  </span>
                </div>
                <div className={styles.kvRow}>
                  <span className={styles.kvLabel}>Timeframe:</span>
                  <span className={styles.kvValue}>3–6 months</span>
                </div>
                <div className={styles.kvRow}>
                  <span className={styles.kvLabel}>Created:</span>
                  <span className={styles.kvValue}>
                    {formatShortDate(project.createdAt)}
                  </span>
                </div>
              </div>
              <button type="button" className={styles.cardFooterBtn}>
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
                    <span className={styles.kvValue}>{documentCount}</span>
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
                <h2>Documents ({documentCount})</h2>
                <button type="button" className={styles.regenSelectedBtn}>
                  <RefreshCw size={12} />
                  Regenerate Selected
                </button>
              </div>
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
                          <span className={styles.docBadge}>Completed</span>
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
                        >
                          <RefreshCw size={14} />
                        </button>
                        <button
                          type="button"
                          className={styles.iconAction}
                          aria-label={`Download ${doc.title}`}
                        >
                          <Download size={14} />
                        </button>
                        <button
                          type="button"
                          className={styles.iconAction}
                          aria-label={`More actions for ${doc.title}`}
                          onClick={() => {
                            if (doc.content) setSelectedDocument(doc);
                          }}
                        >
                          <MoreHorizontal size={14} />
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              <button
                type="button"
                className={styles.viewAllLink}
                onClick={() => setActiveTab("documents")}
              >
                View all documents
                <ArrowRight size={13} />
              </button>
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
                onClick={() =>
                  showToast("Save & regenerate coming soon", "default")
                }
              >
                Save Changes & Regenerate Affected Documents
              </button>
            </section>
          </div>
        </>
      )}

      {activeTab === "documents" && (
        <section className={styles.panelCard}>
          {displayDocuments.length === 0 ? (
            <div className={styles.emptyState}>
              <FileText size={32} />
              <h3>No documents yet</h3>
              <p>Generate your project to create documents.</p>
              <button
                type="button"
                className={styles.primaryBtn}
                onClick={() => void handleStartGeneration()}
              >
                <Play size={14} />
                Generate Blueprint
              </button>
            </div>
          ) : (
            <div className={styles.documentsGrid}>
              {displayDocuments.map((doc) => (
                <article key={doc.id} className={styles.docCard}>
                  <h3 className={styles.docCardTitle}>{doc.title}</h3>
                  <div className={styles.docMeta}>
                    <span className={styles.docBadge}>Completed</span>
                    <span className={styles.docTime}>
                      {timeAgo(doc.updatedAt)}
                    </span>
                  </div>
                  <button
                    type="button"
                    className={styles.viewDocBtn}
                    onClick={() => {
                      if (doc.content) setSelectedDocument(doc);
                      else showToast("Document preview coming soon");
                    }}
                  >
                    View Document
                  </button>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      {activeTab === "generation" && (
        <section className={styles.panelCard}>
          {generationStatus.jobId && project.status === "generating" ? (
            <GenerationProgress
              jobId={generationStatus.jobId}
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
            <li className={styles.activityItem}>
              <span className={styles.activityDot} />
              <div className={styles.activityBody}>
                <div className={styles.activityTitle}>Documents generated</div>
                <div className={styles.activitySub}>
                  {documentCount} planning documents are ready to review
                </div>
              </div>
              <span className={styles.activityTime}>
                {formatFullDate(project.updatedAt)}
              </span>
            </li>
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
    </div>
  );
}
