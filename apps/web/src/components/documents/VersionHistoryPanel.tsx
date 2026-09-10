"use client";

import { Clock, RotateCcw, Eye } from "lucide-react";
import React, { useEffect, useState, useCallback } from "react";


import { ConfirmModal } from "@/components/feedback/ConfirmModal";
import { useToast } from "@/components/feedback/Toast";
import { Badge } from "@/components/foundation/Badge";
import { Button } from "@/components/foundation/Button";
import { projectsAPI, type ProjectDocument } from "@/lib/projects";

import styles from "./VersionHistoryPanel.module.css";

interface VersionHistoryPanelProps {
  projectId: string;
  documentType: string;
  currentDocumentId: string;
  onRestore: (restoredDoc: ProjectDocument) => void;
  onSelectVersion: (doc: ProjectDocument) => void;
  selectedHistoricalDocId?: string;
}

export function VersionHistoryPanel({
  projectId,
  documentType,
  currentDocumentId,
  onRestore,
  onSelectVersion,
  selectedHistoricalDocId,
}: VersionHistoryPanelProps) {
  const { toast } = useToast();
  const [history, setHistory] = useState<ProjectDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [restoringId, setRestoringId] = useState<string | null>(null);
  const [restoreTarget, setRestoreTarget] = useState<ProjectDocument | null>(null);

  const loadHistory = useCallback(async () => {
    try {
      setLoading(true);
      const data = await projectsAPI.getVersionHistory(projectId, documentType);
      setHistory(data);
    } catch (error) {
      toast({
        title: "Failed to load version history",
        variant: "error",
      });
    } finally {
      setLoading(false);
    }
  }, [projectId, documentType, toast]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory, currentDocumentId]);

  const handleRestore = (doc: ProjectDocument) => {
    setRestoreTarget(doc);
  };

  const confirmRestore = async () => {
    const doc = restoreTarget;
    if (!doc) return;
    try {
      setRestoringId(doc.id);
      const restored = await projectsAPI.restoreDocumentVersion(doc.id);
      toast({
        title: `Version ${doc.version} restored successfully`,
        variant: "success",
      });
      onRestore(restored);
      void loadHistory();
    } catch (error) {
      toast({
        title: "Failed to restore version",
        variant: "error",
      });
    } finally {
      setRestoringId(null);
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  if (loading) {
    return (
      <div className={styles.loading}>
        <Clock className={styles.spin} size={20} />
        <span>Loading history...</span>
      </div>
    );
  }

  return (
    <>
    <div className={styles.panel}>
      <h3 className={styles.title}>Version History</h3>
      <div className={styles.list}>
        {history.map((doc) => {
          const isActive = doc.isActive;
          const isCurrentlyViewed = selectedHistoricalDocId === doc.id || (!selectedHistoricalDocId && isActive);

          return (
            <div
              key={doc.id}
              className={`${styles.item} ${isCurrentlyViewed ? styles.viewedItem : ""} ${isActive ? styles.activeItem : ""}`}
            >
              <div className={styles.itemHeader}>
                <div className={styles.versionInfo}>
                  <span className={styles.versionLabel}>v{doc.version}</span>
                  {isActive && (
                    <Badge variant="success" className={styles.activeBadge}>
                      Active
                    </Badge>
                  )}
                </div>
                <span className={styles.date}>{formatDate(doc.updatedAt)}</span>
              </div>
              <div className={styles.actions}>
                <Button
                  variant={isCurrentlyViewed ? "primary" : "ghost"}
                  size="sm"
                  onClick={() => onSelectVersion(doc)}
                  className={styles.actionButton}
                >
                  <Eye size={14} />
                  View
                </Button>
                {!isActive && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => handleRestore(doc)}
                    disabled={restoringId !== null}
                    className={styles.actionButton}
                  >
                    <RotateCcw size={14} />
                    {restoringId === doc.id ? "Restoring..." : "Restore"}
                  </Button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>

    <ConfirmModal
      isOpen={restoreTarget !== null}
      title="Restore Version"
      description={
        restoreTarget
          ? `Are you sure you want to restore Version ${restoreTarget.version}?`
          : undefined
      }
      confirmLabel="Restore"
      onConfirm={() => void confirmRestore()}
      onCancel={() => setRestoreTarget(null)}
    />
    </>
  );
}
