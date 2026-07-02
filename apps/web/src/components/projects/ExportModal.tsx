"use client";

import { 
  Download, 
  FileText, 
  Archive, 
  Code, 
  Mail, 
  Link,
  CheckCircle2
} from "lucide-react";
import React, { useState } from "react";

import { Card } from "@/components/data-display/Card";
import { Modal } from "@/components/feedback/Modal";
import { useToast } from "@/components/feedback/Toast";
import { Badge } from "@/components/foundation/Badge";
import { Button } from "@/components/foundation/Button";
import type { Project } from "@/lib/projects";

import styles from "./ExportModal.module.css";

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: Project;
}

type ExportFormat = "markdown" | "pdf" | "zip" | "json" | "html";

interface ExportOption {
  id: ExportFormat;
  name: string;
  description: string;
  icon: React.ReactNode;
  size: string;
  premium?: boolean;
}

const exportOptions: ExportOption[] = [
  {
    id: "markdown",
    name: "Markdown Bundle",
    description: "All documents as markdown files in a ZIP archive",
    icon: <FileText size={20} />,
    size: "~50KB",
  },
  {
    id: "pdf",
    name: "PDF Report",
    description: "Professional PDF document with all sections",
    icon: <FileText size={20} />,
    size: "~2MB",
    premium: true,
  },
  {
    id: "zip",
    name: "Complete Archive", 
    description: "Full project export with all documents and metadata",
    icon: <Archive size={20} />,
    size: "~100KB",
  },
  {
    id: "json",
    name: "JSON Data",
    description: "Machine-readable format for integrations",
    icon: <Code size={20} />,
    size: "~25KB",
  },
  {
    id: "html",
    name: "Web Page",
    description: "Interactive HTML report for web viewing",
    icon: <Code size={20} />,
    size: "~75KB",
    premium: true,
  },
];

export function ExportModal({ isOpen, onClose, project }: ExportModalProps) {
  const { toast } = useToast();

  const showToast = (title: string, variant: "default" | "success" | "error" = "default") => {
    toast({ title, variant });
  };
  const [selectedFormat, setSelectedFormat] = useState<ExportFormat>("markdown");
  const [exporting, setExporting] = useState(false);
  const [exportStep, setExportStep] = useState<"select" | "generating" | "ready">("select");

  const handleExport = async () => {
    const option = exportOptions.find(opt => opt.id === selectedFormat);
    if (!option) return;

    if (option.premium) {
      showToast("Premium feature - upgrade to access", "default");
      return;
    }

    try {
      setExporting(true);
      setExportStep("generating");

      // Simulate export generation
      await new Promise(resolve => setTimeout(resolve, 2000));

      // In real implementation, this would call the API
      setExportStep("ready");
      
    } catch (error) {
      showToast("Export failed", "error");
      setExportStep("select");
    } finally {
      setExporting(false);
    }
  };

  const handleDownload = () => {
    // In real implementation, trigger actual download
    showToast("Download started", "success");
    handleClose();
  };

  const handleEmailShare = () => {
    const subject = `Project Blueprint: ${project.name}`;
    const body = `I've generated a comprehensive project blueprint for "${project.name}" using PromptForge.\n\nProject Description: ${project.description}\n\nYou can view the full blueprint at: [Download Link]`;
    
    const mailtoUrl = `mailto:?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.open(mailtoUrl);
  };

  const handleCopyLink = async () => {
    try {
      const shareUrl = `${window.location.origin}/shared/${project.id}`;
      await navigator.clipboard.writeText(shareUrl);
      showToast("Share link copied to clipboard", "success");
    } catch (error) {
      showToast("Failed to copy link", "error");
    }
  };

  const handleClose = () => {
    setExportStep("select");
    setSelectedFormat("markdown");
    onClose();
  };

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={handleClose}
      title="Export Project"
    >
      <div className={styles.container}>
        {exportStep === "select" && (
          <>
            <div className={styles.projectInfo}>
              <h3 className={styles.projectName}>{project.name}</h3>
              <p className={styles.projectDescription}>{project.description}</p>
              <div className={styles.projectStats}>
                <span>{project.documentsCount} documents</span>
                <span>•</span>
                <span>Generated {new Date(project.updatedAt).toLocaleDateString()}</span>
              </div>
            </div>

            <div className={styles.section}>
              <h4 className={styles.sectionTitle}>Export Format</h4>
              <div className={styles.optionsGrid}>
                {exportOptions.map((option) => (
                  <Card
                    key={option.id}
                    className={`${styles.optionCard} ${
                      selectedFormat === option.id ? styles.selected : ""
                    } ${option.premium ? styles.premium : ""}`}
                    onClick={() => !option.premium && setSelectedFormat(option.id)}
                  >
                    <div className={styles.optionContent}>
                      <div className={styles.optionHeader}>
                        <div className={styles.optionIcon}>{option.icon}</div>
                        <div className={styles.optionInfo}>
                          <h5 className={styles.optionName}>
                            {option.name}
                            {option.premium && (
                              <Badge variant="warning" className={styles.premiumBadge}>
                                Premium
                              </Badge>
                            )}
                          </h5>
                          <p className={styles.optionDescription}>{option.description}</p>
                        </div>
                      </div>
                      <div className={styles.optionSize}>{option.size}</div>
                    </div>
                  </Card>
                ))}
              </div>
            </div>

            <div className={styles.section}>
              <h4 className={styles.sectionTitle}>Share Options</h4>
              <div className={styles.shareActions}>
                <Button
                  variant="outline"
                  onClick={handleEmailShare}
                  className={styles.shareButton}
                >
                  <Mail size={16} />
                  Email Blueprint
                </Button>
                <Button
                  variant="outline"
                  onClick={handleCopyLink}
                  className={styles.shareButton}
                >
                  <Link size={16} />
                  Copy Share Link
                </Button>
              </div>
            </div>

            <div className={styles.actions}>
              <Button variant="ghost" onClick={handleClose}>
                Cancel
              </Button>
              <Button 
                onClick={handleExport}
                disabled={exporting}
              >
                <Download size={16} />
                {exporting ? "Exporting..." : "Export Project"}
              </Button>
            </div>
          </>
        )}

        {exportStep === "generating" && (
          <div className={styles.generating}>
            <div className={styles.generatingIcon}>
              <div className={styles.spinner} />
            </div>
            <h3>Generating Export</h3>
            <p>Preparing your {exportOptions.find(opt => opt.id === selectedFormat)?.name}...</p>
            <div className={styles.progress}>
              <div className={styles.progressBar}>
                <div className={styles.progressFill} />
              </div>
            </div>
          </div>
        )}

        {exportStep === "ready" && (
          <div className={styles.ready}>
            <div className={styles.readyIcon}>
              <CheckCircle2 size={48} />
            </div>
            <h3>Export Ready!</h3>
            <p>Your {exportOptions.find(opt => opt.id === selectedFormat)?.name} is ready for download.</p>
            
            <div className={styles.downloadInfo}>
              <div className={styles.downloadDetails}>
                <FileText size={20} />
                <div>
                  <div className={styles.fileName}>
                    {project.name.replace(/[^a-z0-9]/gi, "_").toLowerCase()}.{selectedFormat === "zip" ? "zip" : selectedFormat === "json" ? "json" : "zip"}
                  </div>
                  <div className={styles.fileSize}>
                    {exportOptions.find(opt => opt.id === selectedFormat)?.size}
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.actions}>
              <Button variant="ghost" onClick={handleClose}>
                Close
              </Button>
              <Button onClick={handleDownload}>
                <Download size={16} />
                Download Now
              </Button>
            </div>
          </div>
        )}
      </div>
    </Modal>
  );
}