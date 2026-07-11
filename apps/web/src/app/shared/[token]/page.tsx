"use client";

import React, { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { 
  Lock,
  Mail,
  Eye,
  FileText,
  Calendar,
  User,
  AlertTriangle,
  CheckCircle,
  ExternalLink
} from "lucide-react";

import { Button } from "@/components/foundation/Button";
import { Input } from "@/components/forms/Input";
import { Badge } from "@/components/foundation/Badge";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/data-display/Card";
import { useToast } from "@/components/feedback/Toast";
import { shareApi, type SharedProjectInfo, type ShareAccessInfo } from "@/lib/api/share";

import styles from "./page.module.css";

interface SharedProjectDocument {
  title: string;
  type: string;
  content: string;
}

interface SharedProjectData {
  documents: SharedProjectDocument[];
}

interface SharedProjectPageState {
  step: "loading" | "info" | "access" | "project" | "error";
  projectInfo: SharedProjectInfo | null;
  accessInfo: ShareAccessInfo | null;
  projectData: SharedProjectData | null;
  error: string | null;
}

export default function SharedProjectPage() {
  const params = useParams();
  const shareToken = params.token as string;
  const { showToast } = useToast();

  const [state, setState] = useState<SharedProjectPageState>({
    step: "loading",
    projectInfo: null,
    accessInfo: null,
    projectData: null,
    error: null,
  });

  const [accessForm, setAccessForm] = useState({
    password: "",
    email: "",
  });

  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (shareToken) {
      loadProjectInfo();
    }
  }, [shareToken]);

  const loadProjectInfo = async () => {
    try {
      setState(prev => ({ ...prev, step: "loading" }));

      const response = await shareApi.getSharedProjectInfo(shareToken);
      const projectInfo = response.data;

      setState(prev => ({
        ...prev,
        step: "info",
        projectInfo,
      }));

      // If the project doesn't require additional authentication, try to access directly
      if (!projectInfo.requiresPassword && !projectInfo.hasEmailRestrictions && projectInfo.isActive && !projectInfo.isExpired) {
        attemptAccess();
      }
    } catch (error) {
      console.error("Failed to load project info:", error);
      setState(prev => ({
        ...prev,
        step: "error",
        error: error instanceof Error ? error.message : "Failed to load project",
      }));
    }
  };

  const attemptAccess = async () => {
    try {
      setIsLoading(true);

      const accessResponse = await shareApi.accessSharedProject(shareToken, {
        password: accessForm.password || undefined,
        email: accessForm.email || undefined,
      });

      const accessInfo = accessResponse.data;

      // Load project data
      const projectResponse = await shareApi.getSharedProjectData(
        shareToken,
        accessForm.password || undefined
      );

      setState(prev => ({
        ...prev,
        step: "project",
        accessInfo,
        projectData: projectResponse.data,
      }));

      showToast("Access granted!", "success");
    } catch (error) {
      console.error("Access failed:", error);
      setState(prev => ({
        ...prev,
        step: "access",
        error: error instanceof Error ? error.message : "Access denied",
      }));
      showToast(error instanceof Error ? error.message : "Access denied", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAccessSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    attemptAccess();
  };

  if (state.step === "loading") {
    return (
      <div className={styles.container}>
        <div className={styles.loadingState}>
          <div className={styles.spinner} />
          <h2>Loading shared project...</h2>
        </div>
      </div>
    );
  }

  if (state.step === "error") {
    return (
      <div className={styles.container}>
        <div className={styles.errorState}>
          <AlertTriangle size={48} />
          <h2>Unable to Load Project</h2>
          <p>{state.error}</p>
          <Button onClick={loadProjectInfo}>Try Again</Button>
        </div>
      </div>
    );
  }

  if (state.step === "info" || state.step === "access") {
    const { projectInfo } = state;

    if (!projectInfo) {
      return null;
    }

    return (
      <div className={styles.container}>
        <div className={styles.accessForm}>
          <div className={styles.projectHeader}>
            <h1>{projectInfo.projectTitle}</h1>
            <p>{projectInfo.projectDescription}</p>
            <div className={styles.ownerInfo}>
              <User size={16} />
              <span>Shared by {projectInfo.ownerName}</span>
            </div>
          </div>

          {!projectInfo.isActive ? (
            <div className={styles.statusMessage}>
              <AlertTriangle size={20} />
              <div>
                <h3>Share Link Disabled</h3>
                <p>This share link has been disabled by the project owner.</p>
              </div>
            </div>
          ) : projectInfo.isExpired ? (
            <div className={styles.statusMessage}>
              <Calendar size={20} />
              <div>
                <h3>Share Link Expired</h3>
                <p>This share link has expired and is no longer accessible.</p>
              </div>
            </div>
          ) : (
            <Card>
              <CardHeader>
                <CardTitle>Access Required</CardTitle>
              </CardHeader>
              <CardContent>
                {state.error && (
                  <div className={styles.errorMessage}>
                    <AlertTriangle size={16} />
                    {state.error}
                  </div>
                )}

                <form onSubmit={handleAccessSubmit} className={styles.form}>
                  {projectInfo.requiresPassword && (
                    <div className={styles.formGroup}>
                      <label>
                        <Lock size={16} />
                        Password
                      </label>
                      <Input
                        type="password"
                        placeholder="Enter password to access project"
                        value={accessForm.password}
                        onChange={(e) =>
                          setAccessForm(prev => ({ ...prev, password: e.target.value }))
                        }
                        required={projectInfo.requiresPassword}
                      />
                    </div>
                  )}

                  {projectInfo.hasEmailRestrictions && (
                    <div className={styles.formGroup}>
                      <label>
                        <Mail size={16} />
                        Email
                      </label>
                      <Input
                        type="email"
                        placeholder="Enter your email address"
                        value={accessForm.email}
                        onChange={(e) =>
                          setAccessForm(prev => ({ ...prev, email: e.target.value }))
                        }
                        required={projectInfo.hasEmailRestrictions}
                      />
                      <div className={styles.hint}>
                        Your email must be on the allowed list to access this project.
                      </div>
                    </div>
                  )}

                  <Button type="submit" isLoading={isLoading} className={styles.accessButton}>
                    <Eye size={16} />
                    Access Project
                  </Button>
                </form>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    );
  }

  if (state.step === "project" && state.projectData && state.accessInfo) {
    return (
      <div className={styles.container}>
        <div className={styles.projectViewer}>
          {/* Project Header */}
          <div className={styles.projectHeader}>
            <div className={styles.titleSection}>
              <h1>{state.accessInfo.projectTitle}</h1>
              <p>{state.accessInfo.projectDescription}</p>
            </div>
            
            <div className={styles.metaSection}>
              <div className={styles.ownerInfo}>
                <User size={16} />
                <span>{state.accessInfo.owner.name}</span>
              </div>
              
              <Badge
                variant={
                  state.accessInfo.access === "edit"
                    ? "success"
                    : state.accessInfo.access === "comment"
                    ? "warning"
                    : "secondary"
                }
              >
                {state.accessInfo.access === "edit"
                  ? "Full Access"
                  : state.accessInfo.access === "comment"
                  ? "Can Comment"
                  : "View Only"}
              </Badge>
            </div>
          </div>

          {/* Access Permissions Notice */}
          <div className={styles.permissionsNotice}>
            <CheckCircle size={16} />
            <span>
              You have <strong>{state.accessInfo.access}</strong> access to this project.
              {state.accessInfo.canEdit
                ? " You can view and make changes."
                : state.accessInfo.canComment
                ? " You can view and leave comments."
                : " You can view all content."}
            </span>
          </div>

          {/* Documents */}
          <div className={styles.documentsSection}>
            <h2>Project Documents</h2>
            
            {state.projectData.documents.length === 0 ? (
              <div className={styles.emptyDocuments}>
                <FileText size={48} />
                <h3>No documents available</h3>
                <p>This project doesn't have any generated documents yet.</p>
              </div>
            ) : (
              <div className={styles.documentsList}>
                {state.projectData.documents.map((document, index) => (
                  <Card key={index} className={styles.documentCard}>
                    <CardHeader>
                      <CardTitle>
                        <FileText size={20} />
                        {document.title}
                      </CardTitle>
                      <Badge variant="secondary" size="sm">
                        {document.type}
                      </Badge>
                    </CardHeader>
                    <CardContent>
                      <div className={styles.documentContent}>
                        <pre className={styles.documentText}>
                          {document.content}
                        </pre>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className={styles.footer}>
            <div className={styles.branding}>
              <ExternalLink size={14} />
              <span>Powered by PromptForge</span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
}