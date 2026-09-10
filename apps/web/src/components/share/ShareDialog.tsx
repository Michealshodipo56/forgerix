"use client";

import { 
  Share2, 
  Copy, 
  Eye,
  Edit,
  MessageCircle,
  Lock,
  Calendar,
  Mail,
  Users,
  Trash2,
  BarChart3,
  Plus,
} from "lucide-react";
import React, { useState, useEffect } from "react";

import { ConfirmModal } from "@/components/feedback/ConfirmModal";
import { Modal } from "@/components/feedback/Modal";
import { useToast } from "@/components/feedback/Toast";
import { Input } from "@/components/forms/Input";
import { Button } from "@/components/foundation/Button";
import { shareApi, type ShareLink, type ShareLinkOptions } from "@/lib/api/share";

import styles from "./ShareDialog.module.css";

interface ShareDialogProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  projectTitle: string;
}

interface NewLinkForm {
  access: "view" | "comment" | "edit";
  password: string;
  expiresAt: string;
  allowedEmails: string;
}

export function ShareDialog({
  isOpen,
  onClose,
  projectId,
  projectTitle,
}: ShareDialogProps) {
  const { showToast } = useToast();
  const [shareLinks, setShareLinks] = useState<ShareLink[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isCreatingLink, setIsCreatingLink] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [showAnalytics, setShowAnalytics] = useState<string | null>(null);
  const [deleteTargetId, setDeleteTargetId] = useState<string | null>(null);

  const [newLinkForm, setNewLinkForm] = useState<NewLinkForm>({
    access: "view",
    password: "",
    expiresAt: "",
    allowedEmails: "",
  });

  const accessIcons = {
    view: Eye,
    comment: MessageCircle,
    edit: Edit,
  };

  const accessLabels = {
    view: "View only",
    comment: "View & comment",
    edit: "Full access",
  };

  const accessDescriptions = {
    view: "Can view project and documents",
    comment: "Can view and leave comments",
    edit: "Can view, comment, and make changes",
  };

  useEffect(() => {
    if (isOpen) {
      loadShareLinks();
    }
  }, [isOpen, projectId]);

  const loadShareLinks = async () => {
    try {
      setIsLoading(true);
      const response = await shareApi.getProjectShareLinks(projectId);
      setShareLinks(response.data);
    } catch (error) {
      console.error("Failed to load share links:", error);
      showToast("Failed to load share links", "error");
    } finally {
      setIsLoading(false);
    }
  };

  const createShareLink = async () => {
    try {
      setIsCreatingLink(true);

      const options: ShareLinkOptions = {
        access: newLinkForm.access,
        password: newLinkForm.password || undefined,
        expiresAt: newLinkForm.expiresAt || undefined,
        allowedEmails: newLinkForm.allowedEmails
          .split(",")
          .map(email => email.trim())
          .filter(email => email.length > 0),
      };

      const response = await shareApi.createShareLink(projectId, options);
      
      setShareLinks(prev => [...prev, response.data]);
      setShowCreateForm(false);
      setNewLinkForm({
        access: "view",
        password: "",
        expiresAt: "",
        allowedEmails: "",
      });
      
      showToast("Share link created successfully", "success");
    } catch (error) {
      console.error("Failed to create share link:", error);
      showToast("Failed to create share link", "error");
    } finally {
      setIsCreatingLink(false);
    }
  };

  const copyShareLink = async (shareToken: string) => {
    const shareUrl = `${window.location.origin}/shared/${shareToken}`;
    
    try {
      await navigator.clipboard.writeText(shareUrl);
      showToast("Share link copied to clipboard", "success");
    } catch (error) {
      // Fallback for older browsers
      const textArea = document.createElement("textarea");
      textArea.value = shareUrl;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand("copy");
      document.body.removeChild(textArea);
      showToast("Share link copied to clipboard", "success");
    }
  };

  const toggleLinkStatus = async (linkId: string, isActive: boolean) => {
    try {
      const response = await shareApi.updateShareLink(linkId, { isActive });
      setShareLinks(prev =>
        prev.map(link =>
          link.id === linkId ? { ...link, isActive: response.data.isActive } : link
        )
      );
      showToast(
        `Share link ${isActive ? "enabled" : "disabled"}`,
        "success"
      );
    } catch (error) {
      console.error("Failed to update share link:", error);
      showToast("Failed to update share link", "error");
    }
  };

  const deleteShareLink = (linkId: string) => {
    setDeleteTargetId(linkId);
  };

  const confirmDeleteShareLink = async () => {
    const linkId = deleteTargetId;
    if (!linkId) return;
    try {
      await shareApi.deleteShareLink(linkId);
      setShareLinks(prev => prev.filter(link => link.id !== linkId));
      showToast("Share link deleted", "success");
    } catch (error) {
      console.error("Failed to delete share link:", error);
      showToast("Failed to delete share link", "error");
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(undefined, {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const isExpired = (expiresAt?: string) => {
    return expiresAt ? new Date(expiresAt) < new Date() : false;
  };

  const getShareUrl = (shareToken: string) => {
    return `${window.location.origin}/shared/${shareToken}`;
  };

  return (
    <>
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Share Project"
      size="lg"
    >
      <div className={styles.shareDialog}>
        <div className={styles.header}>
          <div className={styles.projectInfo}>
            <h3>{projectTitle}</h3>
            <p>Share this project with others using secure links</p>
          </div>
          <Button
            onClick={() => setShowCreateForm(!showCreateForm)}
            size="sm"
          >
            <Plus size={16} />
            New Link
          </Button>
        </div>

        {showCreateForm && (
          <div className={styles.createForm}>
            <h4>Create New Share Link</h4>
            
            <div className={styles.formGroup}>
              <label>Access Level</label>
              <div className={styles.accessOptions}>
                {Object.entries(accessLabels).map(([access, label]) => {
                  const Icon = accessIcons[access as keyof typeof accessIcons];
                  return (
                    <button
                      key={access}
                      type="button"
                      className={`${styles.accessOption} ${
                        newLinkForm.access === access ? styles.selected : ""
                      }`}
                      onClick={() =>
                        setNewLinkForm(prev => ({ 
                          ...prev, 
                          access: access as "view" | "comment" | "edit" 
                        }))
                      }
                    >
                      <Icon size={16} />
                      <div>
                        <div className={styles.accessLabel}>{label}</div>
                        <div className={styles.accessDescription}>
                          {accessDescriptions[access as keyof typeof accessDescriptions]}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label>Password (Optional)</label>
                <Input
                  type="password"
                  placeholder="Leave empty for no password"
                  value={newLinkForm.password}
                  onChange={(e) =>
                    setNewLinkForm(prev => ({ ...prev, password: e.target.value }))
                  }
                />
              </div>

              <div className={styles.formGroup}>
                <label>Expires At (Optional)</label>
                <Input
                  type="datetime-local"
                  value={newLinkForm.expiresAt}
                  onChange={(e) =>
                    setNewLinkForm(prev => ({ ...prev, expiresAt: e.target.value }))
                  }
                />
              </div>
            </div>

            <div className={styles.formGroup}>
              <label>Allowed Emails (Optional)</label>
              <Input
                placeholder="user1@example.com, user2@example.com"
                value={newLinkForm.allowedEmails}
                onChange={(e) =>
                  setNewLinkForm(prev => ({ ...prev, allowedEmails: e.target.value }))
                }
              />
              <div className={styles.hint}>
                Comma-separated list. Leave empty to allow anyone with the link.
              </div>
            </div>

            <div className={styles.formActions}>
              <Button
                variant="secondary"
                onClick={() => setShowCreateForm(false)}
              >
                Cancel
              </Button>
              <Button
                onClick={createShareLink}
                isLoading={isCreatingLink}
              >
                Create Share Link
              </Button>
            </div>
          </div>
        )}

        <div className={styles.shareLinksSection}>
          <h4>Active Share Links ({shareLinks.filter(link => link.isActive).length})</h4>
          
          {isLoading ? (
            <div className={styles.loadingState}>Loading share links...</div>
          ) : shareLinks.length === 0 ? (
            <div className={styles.emptyState}>
              <Share2 size={48} />
              <h4>No share links created</h4>
              <p>Create your first share link to start collaborating</p>
            </div>
          ) : (
            <div className={styles.shareLinks}>
              {shareLinks.map((link) => {
                const Icon = accessIcons[link.access];
                const expired = isExpired(link.expiresAt);
                
                return (
                  <div
                    key={link.id}
                    className={`${styles.shareLinkCard} ${
                      !link.isActive || expired ? styles.inactive : ""
                    }`}
                  >
                    <div className={styles.linkHeader}>
                      <div className={styles.linkInfo}>
                        <div className={styles.linkTitle}>
                          <Icon size={16} />
                          <span>{accessLabels[link.access]}</span>
                          {link.hasPassword && <Lock size={14} />}
                        </div>
                        <div className={styles.linkMeta}>
                          <span>Created {formatDate(link.createdAt)}</span>
                          {link.expiresAt && (
                            <span className={expired ? styles.expired : ""}>
                              <Calendar size={12} />
                              {expired ? "Expired" : "Expires"} {formatDate(link.expiresAt)}
                            </span>
                          )}
                          <span>
                            <Users size={12} />
                            {link.clickCount} access{link.clickCount !== 1 ? "es" : ""}
                          </span>
                        </div>
                      </div>
                      
                      <div className={styles.linkActions}>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyShareLink(link.shareToken)}
                        >
                          <Copy size={14} />
                        </Button>
                        
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => setShowAnalytics(
                            showAnalytics === link.id ? null : link.id
                          )}
                        >
                          <BarChart3 size={14} />
                        </Button>
                        
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => toggleLinkStatus(link.id, !link.isActive)}
                        >
                          {link.isActive ? "Disable" : "Enable"}
                        </Button>
                        
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => deleteShareLink(link.id)}
                          className={styles.deleteButton}
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </div>

                    <div className={styles.linkUrl}>
                      <Input
                        value={getShareUrl(link.shareToken)}
                        readOnly
                        onClick={(e) => (e.target as HTMLInputElement).select()}
                      />
                    </div>

                    {link.allowedEmails.length > 0 && (
                      <div className={styles.emailRestrictions}>
                        <Mail size={12} />
                        <span>Restricted to: {link.allowedEmails.join(", ")}</span>
                      </div>
                    )}

                    {!link.isActive && (
                      <div className={styles.inactiveWarning}>
                        This link is currently disabled
                      </div>
                    )}

                    {expired && (
                      <div className={styles.expiredWarning}>
                        This link has expired
                      </div>
                    )}

                    {showAnalytics === link.id && (
                      <ShareLinkAnalytics
                        linkId={link.id}
                        onClose={() => setShowAnalytics(null)}
                      />
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </Modal>

    <ConfirmModal
      isOpen={deleteTargetId !== null}
      title="Delete Share Link"
      description="Are you sure you want to delete this share link? This action cannot be undone."
      confirmLabel="Delete"
      variant="danger"
      onConfirm={() => void confirmDeleteShareLink()}
      onCancel={() => setDeleteTargetId(null)}
    />
    </>
  );
}

interface ShareLinkAnalyticsProps {
  linkId: string;
  onClose: () => void;
}

function ShareLinkAnalytics({ linkId, onClose }: ShareLinkAnalyticsProps) {
  const [analytics, setAnalytics] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const loadAnalytics = async () => {
      try {
        const response = await shareApi.getShareLinkAnalytics(linkId);
        setAnalytics(response.data);
      } catch (error) {
        console.error("Failed to load analytics:", error);
      } finally {
        setIsLoading(false);
      }
    };

    loadAnalytics();
  }, [linkId]);

  if (isLoading) {
    return <div className={styles.analyticsLoading}>Loading analytics...</div>;
  }

  if (!analytics) {
    return <div className={styles.analyticsError}>Failed to load analytics</div>;
  }

  return (
    <div className={styles.analytics}>
      <div className={styles.analyticsHeader}>
        <h5>Link Analytics</h5>
        <button className={styles.closeAnalytics} onClick={onClose}>×</button>
      </div>
      
      <div className={styles.analyticsStats}>
        <div className={styles.stat}>
          <div className={styles.statValue}>{analytics.totalAccess}</div>
          <div className={styles.statLabel}>Total Access</div>
        </div>
        <div className={styles.stat}>
          <div className={styles.statValue}>{analytics.uniqueEmails}</div>
          <div className={styles.statLabel}>Unique Users</div>
        </div>
        <div className={styles.stat}>
          <div className={styles.statValue}>{analytics.uniqueIPs}</div>
          <div className={styles.statLabel}>Unique IPs</div>
        </div>
      </div>

      {analytics.recentAccess.length > 0 && (
        <div className={styles.recentAccess}>
          <h6>Recent Access</h6>
          <div className={styles.accessList}>
            {analytics.recentAccess.slice(0, 5).map((access: any, index: number) => (
              <div key={index} className={styles.accessItem}>
                <span className={styles.accessEmail}>
                  {access.email || "Anonymous"}
                </span>
                <span className={styles.accessTime}>
                  {new Date(access.accessedAt).toLocaleString()}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}