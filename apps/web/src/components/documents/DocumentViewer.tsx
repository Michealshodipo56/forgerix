"use client";

import { 
  FileText, 
  Download, 
  Copy, 
  Edit3, 
  Save, 
  X, 
  Eye, 
  Code,
  Maximize2,
  Minimize2
} from "lucide-react";
import React, { useState, useRef, useEffect } from "react";

import { Modal } from "@/components/feedback/Modal";
import { useToast } from "@/components/feedback/Toast";
import { Badge } from "@/components/foundation/Badge";
import { Button } from "@/components/foundation/Button";
import type { ProjectDocument } from "@/lib/projects";

import styles from "./DocumentViewer.module.css";

interface DocumentViewerProps {
  document: ProjectDocument;
  isOpen: boolean;
  onClose: () => void;
  onSave?: (content: string) => Promise<void>;
  readOnly?: boolean;
}

export function DocumentViewer({ 
  document, 
  isOpen, 
  onClose, 
  onSave, 
  readOnly = false 
}: DocumentViewerProps) {
  const { toast } = useToast();

  const showToast = (title: string, variant: "default" | "success" | "error" = "default") => {
    toast({ title, variant });
  };
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(document.content);
  const [saving, setSaving] = useState(false);
  const [viewMode, setViewMode] = useState<"preview" | "raw">("preview");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    setEditedContent(document.content);
    setIsEditing(false);
  }, [document]);

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [isEditing]);

  const handleSave = async () => {
    if (!onSave || editedContent === document.content) {
      setIsEditing(false);
      return;
    }

    try {
      setSaving(true);
      await onSave(editedContent);
      setIsEditing(false);
      showToast("Document saved successfully", "success");
    } catch (error) {
      showToast("Failed to save document", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditedContent(document.content);
    setIsEditing(false);
  };

  const handleCopyContent = async () => {
    try {
      await navigator.clipboard.writeText(document.content);
      showToast("Content copied to clipboard", "success");
    } catch (error) {
      showToast("Failed to copy content", "error");
    }
  };

  const handleDownload = () => {
    const blob = new Blob([document.content], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const link = window.document.createElement("a");
    link.href = url;
    link.download = `${document.title.replace(/[^a-z0-9]/gi, "_").toLowerCase()}.md`;
    window.document.body.appendChild(link);
    link.click();
    window.document.body.removeChild(link);
    URL.revokeObjectURL(url);
    showToast("Document downloaded", "success");
  };

  const renderMarkdown = (content: string) => {
    // Simple markdown-to-HTML renderer
    return content
      .replace(/^# (.*$)/gim, '<h1>$1</h1>')
      .replace(/^## (.*$)/gim, '<h2>$1</h2>')
      .replace(/^### (.*$)/gim, '<h3>$1</h3>')
      .replace(/^#### (.*$)/gim, '<h4>$1</h4>')
      .replace(/^\* (.*$)/gim, '<li>$1</li>')
      .replace(/^\d+\. (.*$)/gim, '<li>$1</li>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/`(.*?)`/g, '<code>$1</code>')
      .replace(/```([\s\S]*?)```/g, '<pre><code>$1</code></pre>')
      .replace(/\n/g, '<br>')
      .replace(/(<li>.*<\/li>)/g, '<ul>$1</ul>')
      .replace(/<\/ul><br><ul>/g, '');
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

  const getDocumentTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      'business_analysis': 'blue',
      'prd': 'green',
      'user_stories': 'purple',
      'architecture': 'orange',
      'database_schema': 'red',
      'backend_spec': 'indigo',
      'frontend_spec': 'pink',
      'api_spec': 'yellow',
      'security_spec': 'gray',
      'roadmap': 'cyan',
      'cursor_prompt': 'emerald',
    };
    return colors[type] || 'neutral';
  };

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={onClose}
      title=""
      className={`${styles.modal} ${isFullscreen ? styles.fullscreen : ""}`}
    >
      <div className={styles.container}>
        {/* Header */}
        <div className={styles.header}>
          <div className={styles.headerLeft}>
            <div className={styles.titleSection}>
              <h2 className={styles.title}>{document.title}</h2>
              <div className={styles.metadata}>
                <Badge 
                  variant="default" 
                  className={styles.typeBadge}
                  style={{ 
                    backgroundColor: `var(--color-${getDocumentTypeColor(document.documentType)}-100)`,
                    color: `var(--color-${getDocumentTypeColor(document.documentType)}-700)`
                  }}
                >
                  <FileText size={12} />
                  {document.documentType.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                </Badge>
                <span className={styles.version}>v{document.version}</span>
                <span className={styles.date}>
                  Updated {formatDate(document.updatedAt)}
                </span>
              </div>
            </div>
          </div>

          <div className={styles.headerActions}>
            <div className={styles.viewControls}>
              <Button
                variant={viewMode === "preview" ? "primary" : "ghost"}
                size="sm"
                onClick={() => setViewMode("preview")}
                disabled={isEditing}
              >
                <Eye size={16} />
                Preview
              </Button>
              <Button
                variant={viewMode === "raw" ? "primary" : "ghost"}
                size="sm"
                onClick={() => setViewMode("raw")}
                disabled={isEditing}
              >
                <Code size={16} />
                Raw
              </Button>
            </div>

            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsFullscreen(!isFullscreen)}
            >
              {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={handleCopyContent}
            >
              <Copy size={16} />
              Copy
            </Button>

            <Button
              variant="ghost"
              size="sm"
              onClick={handleDownload}
            >
              <Download size={16} />
              Download
            </Button>

            {!readOnly && (
              <>
                {isEditing ? (
                  <div className={styles.editActions}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleCancel}
                      disabled={saving}
                    >
                      <X size={16} />
                      Cancel
                    </Button>
                  <Button
                    size="sm"
                    onClick={handleSave}
                    disabled={saving}
                  >
                    <Save size={16} />
                    {saving ? "Saving..." : "Save"}
                  </Button>
                  </div>
                ) : (
                  <Button
                    size="sm"
                    onClick={() => setIsEditing(true)}
                  >
                    <Edit3 size={16} />
                    Edit
                  </Button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Content */}
        <div className={styles.content}>
          {isEditing ? (
            <div className={styles.editor}>
              <textarea
                ref={textareaRef}
                value={editedContent}
                onChange={(e) => setEditedContent(e.target.value)}
                className={styles.textarea}
                placeholder="Enter document content..."
              />
            </div>
          ) : (
            <div className={styles.viewer}>
              {viewMode === "preview" ? (
                <div 
                  className={styles.markdown}
                  dangerouslySetInnerHTML={{ 
                    __html: renderMarkdown(document.content) 
                  }}
                />
              ) : (
                <pre className={styles.rawContent}>
                  {document.content}
                </pre>
              )}
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}