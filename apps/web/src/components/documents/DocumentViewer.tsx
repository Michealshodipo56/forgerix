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
  Minimize2,
  History,
} from "lucide-react";
import React, { useState, useRef, useEffect, useMemo, useCallback } from "react";


import { Modal } from "@/components/feedback/Modal";
import { useToast } from "@/components/feedback/Toast";
import { Badge } from "@/components/foundation/Badge";
import { Button } from "@/components/foundation/Button";
import type { ProjectDocument } from "@/lib/projects";
import { downloadSavedDocument, type DocumentFileFormat } from "@/lib/document-download";

import { DocumentSearch } from "./DocumentSearch";
import { DocumentToc } from "./DocumentToc";
import styles from "./DocumentViewer.module.css";
import {
  countSearchMatches,
  extractToc,
  highlightRawContent,
  renderMarkdown,
} from "./markdown-utils";
import { VersionHistoryPanel } from "./VersionHistoryPanel";

interface DocumentViewerProps {
  document: ProjectDocument;
  isOpen: boolean;
  onClose: () => void;
  onSave?: (content: string) => Promise<void>;
  onRestore?: (restored: ProjectDocument) => void;
  readOnly?: boolean;
}

export function DocumentViewer({
  document,
  isOpen,
  onClose,
  onSave,
  onRestore,
  readOnly = false,
}: DocumentViewerProps) {
  const { toast } = useToast();

  const showToast = (
    title: string,
    variant: "default" | "success" | "error" = "default",
  ) => {
    toast({ title, variant });
  };

  const [displayedDoc, setDisplayedDoc] = useState<ProjectDocument>(document);
  const [showHistory, setShowHistory] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editedContent, setEditedContent] = useState(document.content);
  const [saving, setSaving] = useState(false);
  const [downloadFormat, setDownloadFormat] = useState<DocumentFileFormat>("markdown");
  const [downloading, setDownloading] = useState(false);
  const [viewMode, setViewMode] = useState<"preview" | "raw">("preview");
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentMatchIndex, setCurrentMatchIndex] = useState(0);
  const [activeHeadingId, setActiveHeadingId] = useState<string | null>(null);

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const viewerRef = useRef<HTMLDivElement>(null);
  const markdownRef = useRef<HTMLDivElement>(null);

  const toc = useMemo(
    () => extractToc(displayedDoc.content),
    [displayedDoc.content],
  );

  const matchCount = useMemo(
    () => countSearchMatches(displayedDoc.content, searchQuery),
    [displayedDoc.content, searchQuery],
  );

  useEffect(() => {
    setDisplayedDoc(document);
    setEditedContent(document.content);
    setIsEditing(false);
    setShowHistory(false);
    setSearchQuery("");
    setCurrentMatchIndex(0);
    setActiveHeadingId(null);
  }, [document]);

  useEffect(() => {
    if (isEditing && textareaRef.current) {
      textareaRef.current.focus();
    }
  }, [isEditing]);

  useEffect(() => {
    setCurrentMatchIndex(0);
  }, [searchQuery, displayedDoc.content]);

  const scrollToMatch = useCallback(
    (index: number) => {
      if (!viewerRef.current || matchCount === 0) return;

      const marks = viewerRef.current.querySelectorAll(".search-highlight");
      const target = marks[index];
      if (target) {
        target.scrollIntoView({ behavior: "smooth", block: "center" });
        marks.forEach((mark, i) => {
          mark.classList.toggle("search-highlight-active", i === index);
        });
      }
    },
    [matchCount],
  );

  useEffect(() => {
    if (searchQuery && matchCount > 0) {
      scrollToMatch(currentMatchIndex);
    }
  }, [searchQuery, matchCount, currentMatchIndex, scrollToMatch, viewMode]);

  useEffect(() => {
    if (viewMode !== "preview" || isEditing || !markdownRef.current) return;

    const headings = markdownRef.current.querySelectorAll("h1, h2, h3, h4");
    if (headings.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

        const first = visible[0];
        if (first?.target.id) {
          setActiveHeadingId(first.target.id);
        }
      },
      {
        root: viewerRef.current,
        rootMargin: "-10% 0px -80% 0px",
        threshold: 0,
      },
    );

    headings.forEach((heading) => observer.observe(heading));
    return () => observer.disconnect();
  }, [viewMode, isEditing, displayedDoc.content, toc]);

  const handleSearchNext = () => {
    if (matchCount === 0) return;
    setCurrentMatchIndex((prev) => (prev + 1) % matchCount);
  };

  const handleSearchPrevious = () => {
    if (matchCount === 0) return;
    setCurrentMatchIndex((prev) => (prev - 1 + matchCount) % matchCount);
  };

  const handleTocSelect = (id: string) => {
    const element = markdownRef.current?.querySelector(`#${CSS.escape(id)}`);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "start" });
      setActiveHeadingId(id);
    }
  };

  const handleSave = async () => {
    if (!onSave || editedContent === displayedDoc.content) {
      setIsEditing(false);
      return;
    }

    try {
      setSaving(true);
      await onSave(editedContent);
      setIsEditing(false);
      showToast("Document saved successfully", "success");
    } catch {
      showToast("Failed to save document", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    setEditedContent(displayedDoc.content);
    setIsEditing(false);
  };

  const handleCopyContent = async () => {
    try {
      await navigator.clipboard.writeText(displayedDoc.content);
      showToast("Content copied to clipboard", "success");
    } catch {
      showToast("Failed to copy content", "error");
    }
  };

  const handleDownload = async () => {
    if (downloading || !displayedDoc.content.trim()) return;
    setDownloading(true);
    try {
      await downloadSavedDocument(displayedDoc.id, displayedDoc.title, downloadFormat, viewerRef.current ?? undefined);
      showToast("Document downloaded", "success");
    } catch (error) {
      showToast(error instanceof Error ? error.message : "Document download failed", "error");
    } finally { setDownloading(false); }
  };

  const handleRestoreVersion = (restoredDoc: ProjectDocument) => {
    setDisplayedDoc(restoredDoc);
    setEditedContent(restoredDoc.content);
    setIsEditing(false);
    onRestore?.(restoredDoc);
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const getDocumentTypeColor = (type: string) => {
    const colors: Record<string, string> = {
      business_analysis: "blue",
      prd: "green",
      user_stories: "purple",
      architecture: "orange",
      database_schema: "red",
      backend_spec: "indigo",
      frontend_spec: "pink",
      api_spec: "yellow",
      security_spec: "gray",
      roadmap: "cyan",
      cursor_prompt: "emerald",
    };
    return colors[type] || "neutral";
  };

  const showToc = !isEditing && viewMode === "preview" && !showHistory;
  const previewHtml = useMemo(() => renderMarkdown(displayedDoc.content, { searchQuery, toc }), [displayedDoc.content, searchQuery, toc]);
  const rawHtml = useMemo(() => highlightRawContent(displayedDoc.content, searchQuery), [displayedDoc.content, searchQuery]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      showCloseButton={false}
      className={`${styles.modal} ${isFullscreen ? styles.fullscreen : ""}`}
    >
      <div className={styles.container}>
        {/* Top Header Bar */}
        <div className={styles.headerTop}>
          <div className={styles.titleSection}>
            <h2 className={styles.title}>{displayedDoc.title}</h2>
            <div className={styles.metadata}>
              <Badge
                variant="default"
                className={styles.typeBadge}
                style={{
                  backgroundColor: `var(--color-${getDocumentTypeColor(displayedDoc.documentType)}-100)`,
                  color: `var(--color-${getDocumentTypeColor(displayedDoc.documentType)}-700)`,
                }}
              >
                <FileText size={12} />
                {(displayedDoc.documentType || "Document")
                  .replace(/_/g, " ")
                  .replace(/\b\w/g, (l) => l.toUpperCase())}
              </Badge>
              <span className={styles.version}>v{displayedDoc.version || 1}</span>
              {displayedDoc.isActive !== false ? (
                <Badge variant="success" className={styles.activeBadge}>
                  Active
                </Badge>
              ) : (
                <Badge variant="default" className={styles.inactiveBadge}>
                  Historical Version
                </Badge>
              )}
              {displayedDoc.updatedAt && (
                <span className={styles.date}>
                  Updated {formatDate(displayedDoc.updatedAt)}
                </span>
              )}
            </div>
          </div>

          <div className={styles.headerTopRight}>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsFullscreen(!isFullscreen)}
              title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
            >
              {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
            </Button>
            <Button variant="ghost" size="sm" onClick={onClose} title="Close">
              <X size={18} />
            </Button>
          </div>
        </div>

        {/* Toolbar Bar */}
        <div className={styles.headerToolbar}>
          {!isEditing && (
            <DocumentSearch
              query={searchQuery}
              matchCount={matchCount}
              currentMatch={matchCount === 0 ? 0 : currentMatchIndex + 1}
              onQueryChange={setSearchQuery}
              onNext={handleSearchNext}
              onPrevious={handleSearchPrevious}
              onClear={() => setSearchQuery("")}
            />
          )}

          <div className={styles.toolbarActions}>
            <div className={styles.viewControls}>
              <Button
                variant={viewMode === "preview" ? "primary" : "ghost"}
                size="sm"
                onClick={() => setViewMode("preview")}
                disabled={isEditing}
              >
                <Eye size={14} />
                Document
              </Button>
              <Button
                variant={viewMode === "raw" ? "primary" : "ghost"}
                size="sm"
                onClick={() => setViewMode("raw")}
                disabled={isEditing}
              >
                <Code size={14} />
                Source
              </Button>
            </div>

            <Button variant="ghost" size="sm" onClick={handleCopyContent}>
              <Copy size={14} />
              Copy
            </Button>

            <div className={styles.downloadControls}>
              <select aria-label="Document download format" value={downloadFormat} disabled={downloading || isEditing} onChange={event => setDownloadFormat(event.target.value as DocumentFileFormat)}>
                <option value="markdown">Markdown (.md)</option>
                <option value="pdf">PDF</option>
                <option value="docx">Word (.docx)</option>
              </select>
              <Button variant="primary" size="sm" onClick={() => void handleDownload()} disabled={downloading || isEditing || !displayedDoc.content.trim()}>
                <Download size={14} />
                {downloading ? "Preparing…" : "Download"}
              </Button>
            </div>

            <Button
              variant={showHistory ? "primary" : "ghost"}
              size="sm"
              onClick={() => setShowHistory(!showHistory)}
              disabled={isEditing}
            >
              <History size={14} />
              History
            </Button>

            {!readOnly && displayedDoc.isActive && (
              <>
                {isEditing ? (
                  <div className={styles.editActions}>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={handleCancel}
                      disabled={saving}
                    >
                      <X size={14} />
                      Cancel
                    </Button>
                    <Button size="sm" onClick={handleSave} disabled={saving}>
                      <Save size={14} />
                      {saving ? "Saving..." : "Save"}
                    </Button>
                  </div>
                ) : (
                  <Button size="sm" onClick={() => setIsEditing(true)}>
                    <Edit3 size={14} />
                    Edit
                  </Button>
                )}
              </>
            )}
          </div>
        </div>

        <div className={styles.bodyLayout}>
          {showToc && (
            <DocumentToc
              items={toc}
              activeId={activeHeadingId}
              onSelect={handleTocSelect}
            />
          )}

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
              <div className={styles.viewer} ref={viewerRef}>
                {viewMode === "preview" ? (
                  <div
                    ref={markdownRef}
                    className={styles.markdown}
                    dangerouslySetInnerHTML={{ __html: previewHtml }}
                  />
                ) : (
                  <pre
                    className={styles.rawContent}
                    dangerouslySetInnerHTML={{ __html: rawHtml }}
                  />
                )}
              </div>
            )}
          </div>

          {showHistory && (
            <VersionHistoryPanel
              projectId={document.projectId}
              documentType={document.documentType}
              documentTitle={document.title}
              currentDocumentId={document.id}
              onRestore={handleRestoreVersion}
              onSelectVersion={(doc) => {
                setDisplayedDoc(doc);
                setEditedContent(doc.content);
                setIsEditing(false);
              }}
              selectedHistoricalDocId={displayedDoc.id}
            />
          )}
        </div>
      </div>
    </Modal>
  );
}
