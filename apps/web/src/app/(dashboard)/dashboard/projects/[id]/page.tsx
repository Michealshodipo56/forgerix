"use client";

import { 
  ArrowLeft, 
  Play, 
  Pause, 
  RotateCcw, 
  Download, 
  Share2, 
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  Loader2
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import React, { useEffect, useState, useCallback } from "react";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/data-display/Card";
import { DocumentViewer } from "@/components/documents/DocumentViewer";
import { useToast } from "@/components/feedback/Toast";
import { Badge } from "@/components/foundation/Badge";
import { Button } from "@/components/foundation/Button";
import GenerationLogs from "@/components/GenerationLogs";
import GenerationProgress from "@/components/GenerationProgress";
import { ProjectMemoryPanel } from "@/components/projects/ProjectMemoryPanel";
import { projectsAPI, type Project, type ProjectDocument } from "@/lib/projects";

import styles from "./page.module.css";

interface GenerationStatus {
  jobId?: string;
  status: "idle" | "running" | "completed" | "failed";
  progress: number;
  currentAgent?: string;
  message?: string;
  error?: string;
}

export default function ProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();

  const showToast = (title: string, variant: "default" | "success" | "error" = "default") => {
    toast({ title, variant });
  };
  
  const [project, setProject] = useState<Project | null>(null);
  const [documents, setDocuments] = useState<ProjectDocument[]>([]);
  const [generationStatus, setGenerationStatus] = useState<GenerationStatus>({
    status: "idle",
    progress: 0,
  });
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"overview" | "documents" | "generation">("overview");
  const [selectedDocument, setSelectedDocument] = useState<ProjectDocument | null>(null);

  const loadProject = useCallback(async () => {
    try {
      const data = await projectsAPI.getProject(params.id as string);
      const projectData =
        data && typeof data === "object" && "project" in (data as object)
          ? ((data as unknown as { project: Project }).project)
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
      setGenerationStatus({
        status: normalized.status === "generating" ? "running" : 
                normalized.status === "completed" ? "completed" :
                normalized.status === "failed" ? "failed" : "idle",
        progress: normalized.progress,
      });
    } catch {
      // Fallback to localStorage project
      try {
        const saved = typeof window !== "undefined" ? localStorage.getItem("promptforge_projects") : null;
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
            documents?: { id: string; title: string; content: string; status?: string }[];
          }[];
          const found = list.find((p) => p.id === params.id);
          if (found) {
            setProject({
              id: found.id,
              userId: "local",
              name: found.title || found.name || "Untitled",
              description: found.description || "",
              status: found.status || "completed",
              progress: found.progress ?? 100,
              createdAt: found.createdAt || new Date().toISOString(),
              updatedAt: found.updatedAt || new Date().toISOString(),
              documentsCount: found.documents?.length || 0,
            });
            setGenerationStatus({
              status: found.status === "generating" ? "running" : "completed",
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

    // Try reading documents from localStorage project
    try {
      const saved = typeof window !== "undefined" ? localStorage.getItem("promptforge_projects") : null;
      if (saved) {
        const list = JSON.parse(saved) as {
          id: string;
          documents?: { id: string; title: string; content: string; status?: string }[];
        }[];
        const found = list.find((p) => p.id === params.id);
        if (found && found.documents) {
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
    const loadData = async () => {
      if (params.id) {
        try {
          await Promise.all([loadProject(), loadDocuments()]);
        } catch (error) {
          console.error("Failed to load project data:", error);
        }
      }
    };
    
    void loadData();
  }, [params.id, loadProject, loadDocuments]);

  const handleStartGeneration = async () => {
    if (!project) return;

    try {
      // Read the model and toggles from localStorage
      let aiModel: string | undefined;
      let aiProvider: string | undefined;
      const enabledAgents: string[] = [];
      const agentModels: Record<string, string> = {};

      const frontendToBackendMap: Record<string, string> = {
        "biz-analysis": "business_analysis",
        "prd": "prd",
        "sys-arch": "architecture",
        "db-design": "database",
        "frontend-bp": "frontend",
        "backend-bp": "backend",
        "api-spec": "api",
        "security": "security",
        "scalability": "scalability", // Might map to something else, but we send it forward
        "testing": "testing",
        "devops": "devops"
      };

      try {
        const raw = localStorage.getItem("promptforge_agent_configs");
        if (raw) {
          const configs = JSON.parse(raw) as { id: string; model: string; provider?: string; active?: boolean }[];
          
          for (const conf of configs) {
            const backendType = frontendToBackendMap[conf.id];
            if (backendType) {
              if (conf.active ?? true) {
                enabledAgents.push(backendType);
              }
              if (conf.model) {
                agentModels[backendType] = conf.model;
              }
            }
          }

          const bizConfig = configs.find((c) => c.id === "biz-analysis");
          if (bizConfig?.model) {
            aiModel = bizConfig.model;
            aiProvider = bizConfig.provider || "evomap";
          }
        }
      } catch {
        // ignore localStorage errors — API has defaults
      }

      const { jobId } = await projectsAPI.startGeneration(project.id, {
        aiProvider: aiProvider || "evomap",
        aiModel,
        enabledAgents,
        agentModels,
      });
      setGenerationStatus({
        jobId,
        status: "running",
        progress: 0,
        message: "Starting generation...",
      });
      showToast("Generation started!", "success");
      setActiveTab("generation");
    } catch (error) {
      showToast("Failed to start generation", "error");
    }
  };

  const handleStopGeneration = () => {
    // This would call an API endpoint to cancel the generation
    setGenerationStatus(prev => ({
      ...prev,
      status: "idle",
      message: "Generation stopped by user",
    }));
    showToast("Generation stopped", "default");
  };

  const handleRegenerateProject = async () => {
    if (!confirm("This will restart the generation process. Continue?")) {
      return;
    }
    await handleStartGeneration();
  };

  const handleExportProject = () => {
    // Implementation for exporting project
    showToast("Export feature coming soon!", "default");
  };

  const handleShareProject = () => {
    // Implementation for sharing project
    showToast("Share feature coming soon!", "default");
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const getStatusConfig = (status: string) => {
    switch (status) {
      case "draft":
        return { label: "Draft", variant: "secondary" as const, icon: <FileText size={16} /> };
      case "generating":
        return { label: "Generating", variant: "warning" as const, icon: <Loader2 size={16} className={styles.spin} /> };
      case "completed":
        return { label: "Completed", variant: "success" as const, icon: <CheckCircle2 size={16} /> };
      case "failed":
        return { label: "Failed", variant: "destructive" as const, icon: <AlertCircle size={16} /> };
      default:
        return { label: "Unknown", variant: "secondary" as const, icon: <FileText size={16} /> };
    }
  };

  if (loading) {
    return (
      <div className={styles.loading}>
        <Loader2 className={styles.spin} size={32} />
        <p>Loading project...</p>
      </div>
    );
  }

  if (!project) {
    return (
      <div className={styles.error}>
        <AlertCircle size={32} />
        <p>Project not found</p>
        <Button onClick={() => router.push("/dashboard")}>
          Back to Dashboard
        </Button>
      </div>
    );
  }

  const status = getStatusConfig(project.status);

  return (
    <div className={styles.container}>
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.headerLeft}>
          <Button 
            variant="ghost" 
            onClick={() => router.push("/dashboard")}
            className={styles.backButton}
          >
            <ArrowLeft size={20} />
            Back to Dashboard
          </Button>
          
          <div className={styles.projectInfo}>
            <h1 className={styles.title}>{project.name}</h1>
            <div className={styles.metadata}>
              <Badge 
                variant={
                  status.variant === "secondary" ? "default" : 
                  status.variant === "destructive" ? "error" : 
                  status.variant
                } 
                className={styles.statusBadge}
              >
                {status.icon}
                {status.label}
              </Badge>
              <span className={styles.metaItem}>
                <Clock size={16} />
                Updated {formatDate(project.updatedAt)}
              </span>
              <span className={styles.metaItem}>
                <FileText size={16} />
                {project.documentsCount} documents
              </span>
            </div>
          </div>
        </div>

        <div className={styles.headerActions}>
          {project.status === "completed" && (
            <>
              <Button variant="outline" onClick={handleExportProject}>
                <Download size={16} />
                Export
              </Button>
              <Button variant="outline" onClick={handleShareProject}>
                <Share2 size={16} />
                Share
              </Button>
            </>
          )}
          
          {(project.status === "draft" || project.status === "failed") && (
            <Button onClick={handleStartGeneration}>
              <Play size={16} />
              Generate Blueprint
            </Button>
          )}
          
          {project.status === "generating" && (
            <Button variant="destructive" onClick={handleStopGeneration}>
              <Pause size={16} />
              Stop Generation
            </Button>
          )}
          
          {project.status === "completed" && (
            <Button variant="outline" onClick={handleRegenerateProject}>
              <RotateCcw size={16} />
              Regenerate
            </Button>
          )}
        </div>
      </div>

      {/* Description */}
      <Card className={styles.descriptionCard}>
        <CardContent>
          <p className={styles.description}>{project.description}</p>
        </CardContent>
      </Card>

      {/* Tabs */}
      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${activeTab === "overview" ? styles.activeTab : ""}`}
          onClick={() => setActiveTab("overview")}
        >
          Overview
        </button>
        <button
          className={`${styles.tab} ${activeTab === "documents" ? styles.activeTab : ""}`}
          onClick={() => setActiveTab("documents")}
        >
          Documents ({documents.length})
        </button>
        <button
          className={`${styles.tab} ${activeTab === "generation" ? styles.activeTab : ""}`}
          onClick={() => setActiveTab("generation")}
        >
          Generation
        </button>
      </div>

      {/* Tab Content */}
      <div className={styles.tabContent}>
        {activeTab === "overview" && (
          <div className={styles.overview}>
            <div className={styles.overviewGrid}>
              <Card>
                <CardHeader>
                  <CardTitle>Project Details</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className={styles.detailsList}>
                    <div className={styles.detailItem}>
                      <span className={styles.detailLabel}>Scale Target:</span>
                      <span className={styles.detailValue}>{project.scaleTarget || "Not specified"}</span>
                    </div>
                    <div className={styles.detailItem}>
                      <span className={styles.detailLabel}>Created:</span>
                      <span className={styles.detailValue}>{formatDate(project.createdAt)}</span>
                    </div>
                    <div className={styles.detailItem}>
                      <span className={styles.detailLabel}>Last Generated:</span>
                      <span className={styles.detailValue}>
                        {project.lastGeneratedAt ? formatDate(project.lastGeneratedAt) : "Never"}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Generation Progress</CardTitle>
                </CardHeader>
                <CardContent>
                  {project.status === "generating" && generationStatus.jobId && (
                    <GenerationProgress 
                      jobId={generationStatus.jobId}
                      onComplete={() => {
                        setGenerationStatus(prev => ({ ...prev, status: "completed", progress: 100 }));
                      }}
                      onError={(error) => {
                        setGenerationStatus(prev => ({ ...prev, status: "failed", error }));
                      }}
                    />
                  )
                  }
                  {project.status !== "generating" && (
                    <div className={styles.progressSummary}>
                      <div className={styles.progressBar}>
                        <div 
                          className={styles.progressFill}
                          style={{ width: `${project.progress}%` }}
                        />
                      </div>
                      <span className={styles.progressText}>{project.progress}% Complete</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <ProjectMemoryPanel
              project={project}
              onMemoryChange={(memory) =>
                setProject((prev) => (prev ? { ...prev, memory } : prev))
              }
            />
          </div>
        )}

        {activeTab === "documents" && (
          <div className={styles.documents}>
            {documents.length === 0 ? (
              <div className={styles.emptyState}>
                <FileText size={32} />
                <h3>No documents yet</h3>
                <p>Generate your project to create documents</p>
              </div>
            ) : (
              <div className={styles.documentsGrid}>
                {documents.map((doc) => (
                  <Card key={doc.id} className={styles.documentCard}>
                    <CardHeader>
                      <CardTitle className={styles.documentTitle}>{doc.title}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className={styles.documentMeta}>
                        <span>Version {doc.version}</span>
                        <span>{formatDate(doc.updatedAt)}</span>
                      </div>
                      <Button 
                        variant="outline" 
                        size="sm"
                        className={styles.viewButton}
                        onClick={() => setSelectedDocument(doc)}
                      >
                        View Document
                      </Button>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "generation" && (
          <div className={styles.generation}>
            {generationStatus.jobId && (
              <GenerationLogs jobId={generationStatus.jobId} />
            )}
            {!generationStatus.jobId && project.status !== "generating" && (
              <div className={styles.emptyState}>
                <Play size={32} />
                <h3>No active generation</h3>
                <p>Start a generation to see real-time progress and logs</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Document Editor Modal */}
      {selectedDocument && (
        <DocumentViewer
          document={selectedDocument}
          isOpen={selectedDocument !== null}
          onClose={() => setSelectedDocument(null)}
          onSave={async (content) => {
            const updated = await projectsAPI.updateDocument(selectedDocument.id, { content });
            setSelectedDocument(updated);
            setDocuments(prev =>
              prev.map(d => d.id === updated.id ? updated : d)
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