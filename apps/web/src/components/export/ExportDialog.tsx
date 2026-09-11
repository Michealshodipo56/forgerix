"use client";

import { 
  Download, 
  FileText, 
  File, 
  Archive, 
  Settings,
  Loader2,
  CheckCircle,
  XCircle,
  Clock
} from "lucide-react";
import React, { useEffect, useRef, useState } from "react";

import { Modal } from "@/components/feedback/Modal";
import { useToast } from "@/components/feedback/Toast";
import { Badge } from "@/components/foundation/Badge";
import { Button } from "@/components/foundation/Button";
import { exportApi, type ExportOptions, type ExportJob } from "@/lib/api/export";
import { settingsApi } from "@/lib/api/settings";

import styles from "./ExportDialog.module.css";

interface ExportDialogProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  projectTitle: string;
  availableDocuments?: Array<{
    id: string;
    title: string;
    type: string;
  }>;
}

interface ExportFormData {
  format: "markdown" | "pdf" | "json" | "zip";
  includeDocuments: string[];
  includeMeta: boolean;
  theme: "light" | "dark";
  paperSize: "A4" | "Letter";
  margins: {
    top: string;
    bottom: string;
    left: string;
    right: string;
  };
}

export function ExportDialog({
  isOpen,
  onClose,
  projectId,
  projectTitle,
  availableDocuments = [],
}: ExportDialogProps) {
  const { showToast } = useToast();
  const [step, setStep] = useState<"options" | "processing" | "completed">("options");
  const [exportJob, setExportJob] = useState<ExportJob | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const [formData, setFormData] = useState<ExportFormData>({
    format: "markdown",
    includeDocuments: [],
    includeMeta: true,
    theme: "light",
    paperSize: "A4",
    margins: {
      top: "1in",
      bottom: "1in",
      left: "1in",
      right: "1in",
    },
  });

  const formatIcons = {
    markdown: FileText,
    pdf: File,
    json: Settings,
    zip: Archive,
  };

  const formatDescriptions = {
    markdown: "Single markdown file with all documents",
    pdf: "Professional PDF document with custom styling",
    json: "Machine-readable JSON with all project data",
    zip: "Archive with separate files for each document",
  };

  // Pre-select the user's saved default export format (Settings > Workspace
  // Preferences) the first time the dialog opens, without overriding a
  // manual in-dialog choice made afterward.
  const appliedSavedDefault = useRef(false);
  useEffect(() => {
    if (!isOpen || appliedSavedDefault.current) return;
    appliedSavedDefault.current = true;
    void settingsApi
      .getUserSettings()
      .then(({ data }) => {
        const saved = data.preferences?.defaultExportFormat;
        if (saved) setFormData((prev) => ({ ...prev, format: saved }));
      })
      .catch(() => {
        // Non-fatal — dialog just keeps its "markdown" default.
      });
  }, [isOpen]);

  const handleFormatChange = (format: ExportFormData["format"]) => {
    setFormData(prev => ({ ...prev, format }));
  };

  const handleDocumentToggle = (documentId: string) => {
    setFormData(prev => ({
      ...prev,
      includeDocuments: prev.includeDocuments.includes(documentId)
        ? prev.includeDocuments.filter(id => id !== documentId)
        : [...prev.includeDocuments, documentId],
    }));
  };

  const handleSelectAllDocuments = () => {
    setFormData(prev => ({
      ...prev,
      includeDocuments: availableDocuments.map(doc => doc.id),
    }));
  };

  const handleDeselectAllDocuments = () => {
    setFormData(prev => ({
      ...prev,
      includeDocuments: [],
    }));
  };

  const startExport = async () => {
    try {
      setIsLoading(true);

      const options: ExportOptions = {
        format: formData.format,
        includeDocuments: formData.includeDocuments.length > 0 ? formData.includeDocuments : undefined,
        includeMeta: formData.includeMeta,
        theme: formData.theme,
        paperSize: formData.paperSize,
        margins: formData.margins,
      };

      const result = await exportApi.exportProject(projectId, options);

      if (result.success && result.data) {
        setStep("processing");
        pollExportStatus(result.data.jobId);
      } else {
        throw new Error(result.error || "Failed to start export");
      }
    } catch (error) {
      console.error("Export failed:", error);
      showToast("Export failed", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const pollExportStatus = async (jobId: string) => {
    try {
      const response = await exportApi.getExportStatus(jobId);
      const job = response.data;

      setExportJob(job);

      if (job.status === "completed") {
        setStep("completed");
        showToast("Export completed successfully!", "success");
      } else if (job.status === "failed") {
        setStep("completed");
        showToast("Export failed", "error");
      } else {
        // Continue polling every 2 seconds
        setTimeout(() => pollExportStatus(jobId), 2000);
      }
    } catch (error) {
      console.error("Failed to check export status:", error);
      showToast("Failed to check export status", "error");
    }
  };

  const downloadFile = async () => {
    if (!exportJob) return;

    try {
      const blob = await exportApi.downloadExport(exportJob.id);
      
      // Create download link
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.style.display = "none";
      a.href = url;
      a.download = `${projectTitle.replace(/[^a-z0-9]/gi, "_").toLowerCase()}.${formData.format === "zip" ? "zip" : formData.format === "pdf" ? "pdf" : formData.format === "json" ? "json" : "md"}`;
      
      document.body.appendChild(a);
      a.click();
      
      // Cleanup
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      
      showToast("Download started", "success");
    } catch (error) {
      console.error("Download failed:", error);
      showToast("Download failed", "error");
    }
  };

  const resetDialog = () => {
    setStep("options");
    setExportJob(null);
    setIsLoading(false);
    setFormData({
      format: "markdown",
      includeDocuments: [],
      includeMeta: true,
      theme: "light",
      paperSize: "A4",
      margins: {
        top: "1in",
        bottom: "1in",
        left: "1in",
        right: "1in",
      },
    });
  };

  const handleClose = () => {
    resetDialog();
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Export Project"
      size="lg"
    >
      <div className={styles.exportDialog}>
        {step === "options" && (
          <>
            {/* Format Selection */}
            <div className={styles.section}>
              <h3>Export Format</h3>
              <div className={styles.formatGrid}>
                {Object.entries(formatIcons).map(([format, Icon]) => (
                  <button
                    key={format}
                    className={`${styles.formatOption} ${
                      formData.format === format ? styles.selected : ""
                    }`}
                    onClick={() => handleFormatChange(format as ExportFormData["format"])}
                  >
                    <Icon size={24} />
                    <span className={styles.formatName}>
                      {format.toUpperCase()}
                    </span>
                    <span className={styles.formatDescription}>
                      {formatDescriptions[format as keyof typeof formatDescriptions]}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Document Selection */}
            {availableDocuments.length > 0 && (
              <div className={styles.section}>
                <div className={styles.sectionHeader}>
                  <h3>Documents to Include</h3>
                  <div className={styles.documentActions}>
                    <button
                      type="button"
                      className={styles.textButton}
                      onClick={handleSelectAllDocuments}
                    >
                      Select All
                    </button>
                    <button
                      type="button"
                      className={styles.textButton}
                      onClick={handleDeselectAllDocuments}
                    >
                      Deselect All
                    </button>
                  </div>
                </div>
                <div className={styles.documentList}>
                  {availableDocuments.map((doc) => (
                    <label key={doc.id} className={styles.documentItem}>
                      <input
                        type="checkbox"
                        checked={formData.includeDocuments.includes(doc.id)}
                        onChange={() => handleDocumentToggle(doc.id)}
                      />
                      <div className={styles.documentInfo}>
                        <span className={styles.documentTitle}>{doc.title}</span>
                        <Badge variant="secondary" size="sm">
                          {doc.type}
                        </Badge>
                      </div>
                    </label>
                  ))}
                </div>
                <div className={styles.hint}>
                  Leave empty to include all documents
                </div>
              </div>
            )}

            {/* Options */}
            <div className={styles.section}>
              <h3>Options</h3>
              <div className={styles.options}>
                <label className={styles.checkboxOption}>
                  <input
                    type="checkbox"
                    checked={formData.includeMeta}
                    onChange={(e) =>
                      setFormData(prev => ({ ...prev, includeMeta: e.target.checked }))
                    }
                  />
                  <span>Include metadata</span>
                </label>

                {formData.format === "pdf" && (
                  <>
                    <div className={styles.optionGroup}>
                      <label>Theme</label>
                      <select
                        value={formData.theme}
                        onChange={(e) =>
                          setFormData(prev => ({
                            ...prev,
                            theme: e.target.value as "light" | "dark",
                          }))
                        }
                      >
                        <option value="light">Light</option>
                        <option value="dark">Dark</option>
                      </select>
                    </div>

                    <div className={styles.optionGroup}>
                      <label>Paper Size</label>
                      <select
                        value={formData.paperSize}
                        onChange={(e) =>
                          setFormData(prev => ({
                            ...prev,
                            paperSize: e.target.value as "A4" | "Letter",
                          }))
                        }
                      >
                        <option value="A4">A4</option>
                        <option value="Letter">Letter</option>
                      </select>
                    </div>
                  </>
                )}
              </div>
            </div>

            <div className={styles.actions}>
              <Button variant="secondary" onClick={handleClose}>
                Cancel
              </Button>
              <Button onClick={startExport} isLoading={isLoading}>
                <Download size={16} />
                Start Export
              </Button>
            </div>
          </>
        )}

        {step === "processing" && (
          <div className={styles.processingState}>
            <div className={styles.processingIcon}>
              <Loader2 size={48} className={styles.spinner} />
            </div>
            <h3>Preparing your export...</h3>
            <p>This may take a few moments depending on the project size.</p>
            {exportJob && (
              <div className={styles.jobStatus}>
                <Badge
                  variant={
                    exportJob.status === "processing"
                      ? "warning"
                      : exportJob.status === "completed"
                      ? "success"
                      : "error"
                  }
                >
                  {exportJob.status}
                </Badge>
              </div>
            )}
          </div>
        )}

        {step === "completed" && exportJob && (
          <div className={styles.completedState}>
            <div className={styles.completedIcon}>
              {exportJob.status === "completed" ? (
                <CheckCircle size={48} className={styles.successIcon} />
              ) : (
                <XCircle size={48} className={styles.errorIcon} />
              )}
            </div>

            {exportJob.status === "completed" ? (
              <>
                <h3>Export Ready!</h3>
                <p>Your {formData.format.toUpperCase()} export has been prepared.</p>
                
                <div className={styles.exportInfo}>
                  <div className={styles.infoRow}>
                    <span>Format:</span>
                    <Badge variant="primary">{formData.format.toUpperCase()}</Badge>
                  </div>
                  {exportJob.expiresAt && (
                    <div className={styles.infoRow}>
                      <span>Expires:</span>
                      <span className={styles.expiryDate}>
                        <Clock size={14} />
                        {new Date(exportJob.expiresAt).toLocaleString()}
                      </span>
                    </div>
                  )}
                </div>

                <div className={styles.actions}>
                  <Button variant="secondary" onClick={handleClose}>
                    Close
                  </Button>
                  <Button onClick={downloadFile}>
                    <Download size={16} />
                    Download
                  </Button>
                </div>
              </>
            ) : (
              <>
                <h3>Export Failed</h3>
                <p>{exportJob.errorMessage || "An error occurred during export."}</p>
                
                <div className={styles.actions}>
                  <Button variant="secondary" onClick={handleClose}>
                    Close
                  </Button>
                  <Button onClick={() => setStep("options")}>
                    Try Again
                  </Button>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}