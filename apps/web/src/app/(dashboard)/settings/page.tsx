"use client";

import {
  Pencil,
  Check,
  X,
  Zap,
  Shield,
  Laptop,
  Smartphone,
  Monitor as MonitorIcon,
  AlertTriangle,
  Bell,
  Monitor,
  LogOut,
} from "lucide-react";
import React, { useState, useRef, useEffect, useCallback } from "react";

import { PromptModal } from "@/components/feedback/PromptModal";
import { useToast } from "@/components/feedback/Toast";
import { ChangePasswordModal } from "@/components/settings/ChangePasswordModal";
import { useUsage } from "@/context/UsageContext";
import { useAvailableModels } from "@/hooks/useAvailableModels";
import { profileApi, resolveAssetUrl, type UserProfile, type UserSession } from "@/lib/api/profile";
import { forgetAllRepositoryCredentials } from "@/lib/api/repositoryExport";
import { settingsApi, type UserSettings } from "@/lib/api/settings";
import { teamsApi, type TeamView, type TeamMemberView } from "@/lib/api/teams";
import { useAuth } from "@/lib/auth";
import { authClient } from "@/lib/auth/client";

import styles from "./page.module.css";

const EXPORT_FORMATS: { value: NonNullable<UserSettings["preferences"]["defaultExportFormat"]>; label: string }[] = [
  { value: "markdown", label: "Markdown (.md)" },
  { value: "json", label: "JSON (.json)" },
  { value: "pdf", label: "PDF (.pdf)" },
  { value: "zip", label: "ZIP Archive (.zip)" },
];

const NOTIFICATION_TOGGLES: { key: keyof UserSettings["notifications"]; label: string }[] = [
  { key: "email", label: "Email Updates" },
  { key: "push", label: "Push Notifications" },
  { key: "generationComplete", label: "Project Completion Alerts" },
  { key: "weeklyReport", label: "Weekly Summary Report" },
  { key: "newFeatures", label: "New Feature Announcements" },
  { key: "marketing", label: "Marketing & Promotions" },
];

function initials(name: string | null): string {
  if (!name) return "?";
  const parts = name.trim().split(/\s+/);
  return parts
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("") || "?";
}

export default function SettingsPage() {
  const { toast } = useToast();
  const { user, loading: authLoading, logout, setProfileAvatar } = useAuth();
  const usage = useUsage();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Profile ──────────────────────────────────────────────────────────
  const [profileData, setProfile] = useState<UserProfile | null>(null);
  const profile = profileData?.id === user?.id ? profileData : null;
  const [avatarUploading, setAvatarUploading] = useState(false);
  const [failedAvatar, setFailedAvatar] = useState<string | null>(null);

  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState("");
  const [savingName, setSavingName] = useState(false);

  const [editingTitle, setEditingTitle] = useState(false);
  const [titleInput, setTitleInput] = useState("");
  const [savingTitle, setSavingTitle] = useState(false);

  useEffect(() => {
    // The dashboard can mount while Neon is still restoring its session.
    // Fetch only once the authenticated user is known, then refetch when the
    // account changes instead of leaving a failed first request blank forever.
    if (authLoading || !user?.id) return;
    let cancelled = false;
    void (async () => {
      try {
        const data = await profileApi.getProfile();
        if (!cancelled) setProfile(data);
      } catch {
        // Quietly fail or log to console on load to avoid overwhelming UI with error toasts
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user?.id]);

  // ── AI model + export format + notifications (all live in /settings) ──
  const [defaultAiModel, setDefaultAiModel] = useState("");
  const {
    models: availableModels,
    provider: modelsProvider,
    source: modelsSource,
    loading: modelsLoading,
  } = useAvailableModels(!authLoading && Boolean(user?.id));

  const [exportFormat, setExportFormat] = useState<UserSettings["preferences"]["defaultExportFormat"]>("markdown");

  const [notifications, setNotifications] = useState<UserSettings["notifications"]>({
    email: true,
    push: true,
    generationComplete: true,
    weeklyReport: false,
    newFeatures: true,
    marketing: false,
  });

  useEffect(() => {
    if (authLoading || !user?.id) return;
    let cancelled = false;

    void (async () => {
      try {
        const settingsResult = await settingsApi.getUserSettings();
        if (cancelled) return;

        const savedModel = settingsResult.data.preferences?.defaultAiModel;
        setDefaultAiModel(savedModel || "");

        setExportFormat(settingsResult.data.preferences?.defaultExportFormat || "markdown");
        if (settingsResult.data.notifications) {
          setNotifications(settingsResult.data.notifications);
        }
      } catch {
        // Quiet background catch
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, user?.id]);

  useEffect(() => {
    if (modelsLoading) return;
    setDefaultAiModel((current) =>
      current && availableModels.some((model) => model.id === current)
        ? current
        : availableModels[0]?.id || "",
    );
  }, [availableModels, modelsLoading]);

  const handleDefaultModelChange = (modelId: string) => {
    setDefaultAiModel(modelId);
    void settingsApi
      .updateUserSettings({ preferences: { defaultAiModel: modelId } })
      .then(() => toast({ title: "Default AI model updated", variant: "success" }))
      .catch(() =>
        toast({ title: "Failed to save default AI model", variant: "error" }),
      );
  };

  const handleExportFormatChange = (
    format: NonNullable<UserSettings["preferences"]["defaultExportFormat"]>,
  ) => {
    setExportFormat(format);
    void settingsApi
      .updateUserSettings({ preferences: { defaultExportFormat: format } })
      .then(() => toast({ title: "Default export format updated", variant: "success" }))
      .catch(() =>
        toast({ title: "Failed to save default export format", variant: "error" }),
      );
  };

  const handleNotificationToggle = (key: keyof UserSettings["notifications"]) => {
    const nextValue = !notifications[key];
    setNotifications((prev) => ({ ...prev, [key]: nextValue }));
    void settingsApi
      .updateUserSettings({ notifications: { [key]: nextValue } })
      .catch(() => {
        toast({ title: "Failed to save notification preference", variant: "error" });
        setNotifications((prev) => ({ ...prev, [key]: !nextValue }));
      });
  };

  // ── Active sessions ─────────────────────────────────────────────────
  const [sessions, setSessions] = useState<UserSession[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [sessionsError, setSessionsError] = useState(false);

  const loadSessions = useCallback(async () => {
    try {
      setSessionsError(false);
      const data = await profileApi.getSessions();
      setSessions(data);
    } catch {
      setSessionsError(true);
      setSessions([]);
    } finally {
      setSessionsLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (authLoading || !user?.id) return;
    void loadSessions();
  }, [authLoading, user?.id, loadSessions]);

  const handleRevokeSession = async (sessionId: string) => {
    try {
      await profileApi.revokeSession(sessionId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      toast({ title: "Session revoked", variant: "success" });
    } catch {
      toast({ title: "Failed to revoke session", variant: "error" });
    }
  };

  // ── Team / workspace ────────────────────────────────────────────────
  const [team, setTeam] = useState<TeamView | null>(null);
  const [members, setMembers] = useState<TeamMemberView[]>([]);
  const [teamLoading, setTeamLoading] = useState(true);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);

  const loadTeam = useCallback(async () => {
    try {
      const data = await teamsApi.getMyTeam();
      setTeam(data.team);
      setMembers(data.members);
    } catch {
      // Quiet background catch
    } finally {
      setTeamLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (authLoading || !user?.id) return;
    void loadTeam();
  }, [authLoading, user?.id, loadTeam]);

  const isOwner = !!profile && !!team && team.ownerId === profile.id;

  const handleInviteMember = async (email: string) => {
    try {
      const { inviteId } = await teamsApi.createInvite({ email: email.trim() || undefined, role: "editor" });
      const inviteUrl = `${window.location.origin}/invite/${inviteId}`;
      setInviteModalOpen(false);
      await loadTeam();

      try {
        await navigator.clipboard.writeText(inviteUrl);
        toast({ title: "Invite link copied to clipboard", variant: "success" });
      } catch {
        toast({ title: `Invite link: ${inviteUrl}`, variant: "default" });
      }
    } catch (err) {
      toast({
        title: err instanceof Error ? err.message : "Failed to create invite",
        variant: "error",
      });
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    try {
      await teamsApi.removeMember(memberId);
      setMembers((prev) => prev.filter((m) => m.id !== memberId));
      toast({ title: "Member removed", variant: "success" });
    } catch (err) {
      toast({
        title: err instanceof Error ? err.message : "Failed to remove member",
        variant: "error",
      });
    }
  };

  // ── Profile edit handlers ───────────────────────────────────────────
  const handleAvatarChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !profile) return;
    setAvatarUploading(true);
    try {
      const updated = await profileApi.uploadAvatar(file);
      setProfile(updated);
      setProfileAvatar(updated.id, updated.avatarUrl);
      setFailedAvatar(null);
      toast({ title: "Avatar updated", variant: "success" });
    } catch (err) {
      toast({
        title: err instanceof Error ? err.message : "Failed to upload avatar",
        variant: "error",
      });
    } finally {
      setAvatarUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const removeAvatar = async () => {
    if (!profile?.avatarUrl || avatarUploading) return;
    setAvatarUploading(true);
    try {
      const updated = await profileApi.deleteAvatar();
      setProfile(updated);
      setProfileAvatar(updated.id, updated.avatarUrl);
      setFailedAvatar(null);
      toast({ title: "Profile picture removed", variant: "success" });
    } catch (err) {
      toast({ title: err instanceof Error ? err.message : "Failed to remove profile picture", variant: "error" });
    } finally {
      setAvatarUploading(false);
    }
  };

  const startEditName = () => {
    if (!user) return;
    setNameInput(profile?.name || user.name || "");
    setEditingName(true);
  };

  const saveName = async () => {
    const trimmed = nameInput.trim();
    if (!trimmed || trimmed.length < 2) {
      toast({ title: "Name must be at least 2 characters", variant: "error" });
      return;
    }
    setSavingName(true);
    try {
      const result = await authClient.updateUser({ name: trimmed });
      if (result?.error) {
        throw new Error(result.error.message || "Failed to update name");
      }
      setProfile((prev) => (prev ? { ...prev, name: trimmed } : prev));
      setEditingName(false);
      toast({ title: "Name updated", variant: "success" });
    } catch (err) {
      toast({
        title: err instanceof Error ? err.message : "Failed to update name",
        variant: "error",
      });
    } finally {
      setSavingName(false);
    }
  };

  const startEditTitle = () => {
    if (!profile) return;
    setTitleInput(profile.title || "");
    setEditingTitle(true);
  };

  const saveTitle = async () => {
    setSavingTitle(true);
    try {
      const updated = await profileApi.updateProfile({ title: titleInput.trim() });
      setProfile(updated);
      setEditingTitle(false);
      toast({ title: "Title updated", variant: "success" });
    } catch (err) {
      toast({
        title: err instanceof Error ? err.message : "Failed to update title",
        variant: "error",
      });
    } finally {
      setSavingTitle(false);
    }
  };

  // ── Danger zone ──────────────────────────────────────────────────────
  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);

  const handleDeleteAccount = async () => {
    await forgetAllRepositoryCredentials();
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const result = await authClient.deleteUser({
      callbackURL: origin ? `${origin}/login` : "/login",
    });
    if (result?.error) {
      throw new Error(
        result.error.message || "Could not delete your account.",
      );
    }
    setDeleteAccountOpen(false);
    toast({
      title:
        (result?.data as { message?: string } | undefined)?.message ||
        "Account deletion requested — check your email to confirm.",
      variant: "default",
    });
  };

  // Core identity comes from the already-restored Neon session. The API adds
  // app-specific fields, but an unavailable profile endpoint must not hide
  // the user's name, email, or provider avatar.
  const displayName = profile?.name || user?.name || null;
  const avatarSrc = resolveAssetUrl(profile?.avatarUrl) || resolveAssetUrl(user?.avatarUrl) || null;

  return (
    <div className={styles.container}>
      {/* Page Header */}
      <div className={styles.pageHeader}>
        <div className={styles.breadcrumb}>
          <span>Settings</span>
          <span>&gt;</span>
          <span className={styles.breadcrumbCurrent}>Account</span>
        </div>
        <h1 className={styles.pageTitle}>Account Settings</h1>
        <p className={styles.pageSubtitle}>
          Manage your profile, security, and workspace preferences.
        </p>
      </div>

      {/* Hidden File Input for Avatar */}
      <input
        type="file"
        ref={fileInputRef}
        style={{ display: "none" }}
        accept="image/jpeg,image/png,image/webp"
        onChange={handleAvatarChange}
      />

      {/* Two-Column Cards Grid */}
      <nav className={styles.settingsNav} aria-label="Settings sections">{["profile","usage","security","danger","workspace","sessions","notifications"] .map(section => <a key={section} href={"#settings-"+section}>{section === "danger" ? "Danger zone" : section}</a>)}</nav>
      <div className={styles.cardsGrid}>
        {/* ── LEFT COLUMN ── */}
        <div className={styles.leftColumn}>
          {/* Profile Summary Card */}
          <div id="settings-profile" className={`${styles.card} ${styles.profileCard}`}>
            <div className={styles.avatarWrapper}>
              {avatarSrc && avatarSrc !== failedAvatar ? (
                <img src={avatarSrc} alt={displayName || "Avatar"} className={styles.avatarImg} onError={() => setFailedAvatar(avatarSrc)} />
              ) : (
                <div className={styles.avatarFallback}>{initials(displayName)}</div>
              )}
              <button
                className={styles.avatarEditBtn}
                onClick={() => fileInputRef.current?.click()}
                disabled={avatarUploading || !profile}
                aria-label="Edit Profile Picture"
              >
                <Pencil size={12} />
              </button>
            </div>

            {profile?.avatarUrl && (
              <button type="button" onClick={() => void removeAvatar()} disabled={avatarUploading} className={styles.removeAvatarBtn}>
                Remove profile picture
              </button>
            )}

            {editingName ? (
              <div className={styles.inlineEditRow}>
                <input
                  className={styles.inlineEditInput}
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  autoFocus
                  disabled={savingName}
                />
                <button className={styles.inlineEditBtn} onClick={() => void saveName()} disabled={savingName} aria-label="Save name">
                  <Check size={14} />
                </button>
                <button className={styles.inlineEditBtn} onClick={() => setEditingName(false)} disabled={savingName} aria-label="Cancel">
                  <X size={14} />
                </button>
              </div>
            ) : (
              <h2 className={styles.profileName}>
                {displayName || "…"}
                <button className={styles.inlineEditTrigger} onClick={startEditName} disabled={!user} aria-label="Edit name">
                  <Pencil size={11} />
                </button>
              </h2>
            )}

            {editingTitle ? (
              <div className={styles.inlineEditRow}>
                <input
                  className={styles.inlineEditInput}
                  value={titleInput}
                  onChange={(e) => setTitleInput(e.target.value)}
                  placeholder="e.g. Senior AI Architect"
                  autoFocus
                  disabled={savingTitle}
                />
                <button className={styles.inlineEditBtn} onClick={() => void saveTitle()} disabled={savingTitle} aria-label="Save title">
                  <Check size={14} />
                </button>
                <button className={styles.inlineEditBtn} onClick={() => setEditingTitle(false)} disabled={savingTitle} aria-label="Cancel">
                  <X size={14} />
                </button>
              </div>
            ) : (
              <div className={styles.profileRole}>
                {profile?.title || "Add a title"}
                <button className={styles.inlineEditTrigger} onClick={startEditTitle} disabled={!profile} aria-label="Edit title">
                  <Pencil size={11} />
                </button>
              </div>
            )}

            <div className={styles.profileEmail}>{profile?.email || user?.email}</div>
            <div className={styles.profileActions}>
              <span className={styles.premiumBadgeBtn}>
                <Zap size={14} fill="currentColor" />
                <span>{profile?.plan === "paid" ? "Premium Plan" : "Free Plan"}</span>
              </span>
              <button
                type="button"
                className={styles.profileLogoutBtn}
                onClick={() => void logout()}
              >
                <LogOut size={14} />
                <span>Log Out</span>
              </button>
            </div>
          </div>

          {/* Quota & Usage Card */}
          <div id="settings-usage" className={styles.card}>
            <div className={styles.cardHeaderRow}>
              <div className={styles.quotaHeaderTag}>
                <Zap size={14} />
                <span>QUOTA & USAGE</span>
              </div>
              <span className={styles.resetTag}>Resets {usage.resetDateLabel}</span>
            </div>
            <div className={styles.usageLabel}>TOKENS USED</div>
            <div className={styles.usageValueRow}>
              <div>
                <span className={styles.bigTokens}>{formatTokenShort(usage.tokensUsed)}</span>{" "}
                <span className={styles.tokensMax}>of {formatTokenShort(usage.tokensLimit)} tokens</span>
              </div>
              <span className={styles.planPercentBadge}>{usage.usagePercent}% of plan</span>
            </div>
            <div className={styles.progressBarTrack}>
              <div className={styles.progressBarFill} style={{ width: `${usage.usagePercent}%` }} />
            </div>
            <div className={styles.progressLabels}>
              <span>0</span>
              <span>{formatTokenShort(usage.tokensLimit)}</span>
            </div>
          </div>

          {/* Security Card */}
          <div id="settings-security" className={styles.card}>
            <div className={styles.cardHeaderRow}>
              <div className={styles.cardTitle}>
                <Shield size={18} className={styles.cardTitleIcon} />
                <span>Security</span>
              </div>
            </div>
            <div className={styles.securityRow}>
              <div>
                <div className={styles.securityInfoTitle}>Password</div>
                <div className={styles.securityInfoSub}>Managed by your account provider</div>
              </div>
              <button
                className={styles.updateBtn}
                onClick={() => setChangePasswordOpen(true)}
              >
                Update
              </button>
            </div>
            <div className={styles.securityRow}>
              <div>
                <div className={styles.securityInfoTitle}>Account Session</div>
                <div className={styles.securityInfoSub}>Sign out of your account on this device</div>
              </div>
              <button
                type="button"
                className={styles.logoutBtn}
                onClick={() => void logout()}
              >
                <LogOut size={14} />
                <span>Log Out</span>
              </button>
            </div>
          </div>

          {/* Danger Zone Card - Moved to left column */}
          <div id="settings-danger" className={`${styles.card} ${styles.dangerCard}`}>
            <div className={styles.dangerHeader}>
              <AlertTriangle size={18} />
              <span>Danger Zone</span>
            </div>
            <div className={styles.dangerContent}>
              <div>
                <div className={styles.dangerTitle}>Delete Account</div>
                <div className={styles.dangerSub}>
                  Once you delete your account, there is no going back. Please be certain.
                </div>
              </div>
              <button
                className={styles.deleteAccountBtn}
                onClick={() => setDeleteAccountOpen(true)}
              >
                Delete Account
              </button>
            </div>
          </div>
        </div>

        {/* ── RIGHT COLUMN ── */}
        <div className={styles.rightColumn}>
          {/* Workspace Settings Card */}
          <div id="settings-workspace" className={styles.card}>
            <div className={styles.cardHeaderRow}>
              <div className={styles.cardTitle}>
                <Monitor size={18} className={styles.cardTitleIcon} />
                <span>Workspace Settings</span>
              </div>
              <span className={styles.workspaceBadge}>{team?.name || "Workspace"}</span>
            </div>

            <div className={styles.sectionLabel}>TEAM MEMBERS</div>
            <div className={styles.membersList}>
              {teamLoading ? (
                <p className={styles.emptyState}>Loading members…</p>
              ) : (
                members.map((member) => (
                  <div key={member.id} className={styles.memberItem}>
                    <div className={styles.memberLeft}>
                      <div
                        className={`${styles.memberAvatar} ${!member.isYou ? styles.memberAvatarAlt : ""}`}
                      >
                        {initials(member.name)}
                      </div>
                      <div>
                        <div className={styles.memberName}>
                          {member.name || member.email || "Pending"}
                          {member.isYou && " (You)"}
                          {member.status === "invited" && (
                            <span className={styles.invitedBadge}>Invited</span>
                          )}
                        </div>
                        <div className={styles.memberRole}>
                          {member.role.charAt(0).toUpperCase() + member.role.slice(1)}
                        </div>
                      </div>
                    </div>
                    {isOwner && member.role !== "owner" && (
                      <button
                        className={styles.revokeBtn}
                        onClick={() => void handleRemoveMember(member.id)}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>

            {isOwner && (
              <button
                className={styles.inviteMemberBtn}
                onClick={() => setInviteModalOpen(true)}
              >
                + Invite Member
              </button>
            )}

            <div className={styles.sectionLabel}>WORKSPACE PREFERENCES</div>
            <div className={styles.prefsGrid}>
              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel}>Default AI Model</label>
                <span className={styles.fieldHint}>
                  {modelsLoading
                    ? "Loading available models…"
                    : modelsProvider === "none" || availableModels.length === 0
                      ? "No compatible models found. Add or verify a key in Agents / API"
                      : modelsSource === "account"
                        ? `Available through your saved ${modelsProvider} key`
                        : `Available through the workspace ${modelsProvider} key`}
                </span>
                <select
                  className={styles.selectInput}
                  value={defaultAiModel}
                  onChange={(e) => handleDefaultModelChange(e.target.value)}
                  disabled={modelsLoading || availableModels.length === 0}
                >
                  {availableModels.length === 0 ? (
                    <option value="">No models available</option>
                  ) : (
                    availableModels.map((model) => (
                      <option key={model.id} value={model.id}>
                        {model.name}
                      </option>
                    ))
                  )}
                </select>
              </div>
              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel}>Default Export Format</label>
                <span className={styles.fieldHint}>Pre-selected when you export a project</span>
                <select
                  className={styles.selectInput}
                  value={exportFormat}
                  onChange={(e) =>
                    handleExportFormatChange(
                      e.target.value as NonNullable<UserSettings["preferences"]["defaultExportFormat"]>,
                    )
                  }
                >
                  {EXPORT_FORMATS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Active Sessions Card */}
          <div id="settings-sessions" className={styles.card}>
            <div className={styles.cardHeaderRow}>
              <div className={styles.cardTitle}>
                <Laptop size={18} className={styles.cardTitleIcon} />
                <span>Active Sessions</span>
              </div>
            </div>
            <div className={styles.sessionsList}>
              {sessionsLoading ? (
                <p className={styles.emptyState}>Loading sessions…</p>
              ) : sessionsError ? (
                <p className={styles.emptyState} role="alert">Unable to load active sessions. Refresh the page to try again.</p>
              ) : sessions.length === 0 ? (
                <p className={styles.emptyState}>No active sessions found.</p>
              ) : (
                sessions.map((session) => (
                  <div key={session.id} className={styles.sessionItem}>
                    <div className={styles.sessionLeft}>
                      <div className={styles.sessionIconBox}>
                        {session.deviceName === "Mobile device" ? (
                          <Smartphone size={18} />
                        ) : (
                          <MonitorIcon size={18} />
                        )}
                      </div>
                      <div>
                        <div className={styles.sessionTitle}>
                          {session.deviceName} – {session.ipAddress}
                        </div>
                        <div className={styles.sessionSub}>
                          {session.isCurrent
                            ? `Current Session • Last active ${formatSessionDate(session.lastActiveAt)}`
                            : `Last active ${formatSessionDate(session.lastActiveAt)}`}
                        </div>
                      </div>
                    </div>
                    {!session.isCurrent && (
                      <button
                        className={styles.revokeBtn}
                        onClick={() => void handleRevokeSession(session.id)}
                      >
                        Revoke
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Notification Preferences Card */}
          <div id="settings-notifications" className={styles.card}>
            <div className={styles.cardHeaderRow}>
              <div className={styles.cardTitle}>
                <Bell size={18} className={styles.cardTitleIcon} />
                <span>Notification Preferences</span>
              </div>
            </div>
            <div className={styles.notifGrid}>
              {NOTIFICATION_TOGGLES.map(({ key, label }) => (
                <div key={key} className={styles.notifToggleCard}>
                  <span className={styles.notifLabel}>{label}</span>
                  <button
                    className={`${styles.toggleSwitch} ${
                      notifications[key] ? styles.toggleSwitchChecked : ""
                    }`}
                    onClick={() => handleNotificationToggle(key)}
                    aria-label={`Toggle ${label}`}
                  >
                    <div className={styles.toggleHandle}>
                      {notifications[key] && (
                        <Check size={10} className={styles.toggleCheckIcon} />
                      )}
                    </div>
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <ChangePasswordModal
        isOpen={changePasswordOpen}
        onClose={() => setChangePasswordOpen(false)}
        onSuccess={() =>
          toast({ title: "Password updated successfully", variant: "success" })
        }
      />

      <PromptModal
        isOpen={inviteModalOpen}
        title="Invite Team Member"
        description="Creates a shareable invite link — no email is sent. Anyone with the link can join as an Editor."
        label="Email (optional, for your reference)"
        placeholder="teammate@company.com"
        type="email"
        required={false}
        confirmLabel="Create Invite Link"
        validate={(value) =>
          !value || /\S+@\S+\.\S+/.test(value) ? null : "Enter a valid email address."
        }
        onConfirm={(email) => handleInviteMember(email)}
        onCancel={() => setInviteModalOpen(false)}
      />

      <PromptModal
        isOpen={deleteAccountOpen}
        title="Delete Account"
        description='This is permanent and cannot be undone. Type "DELETE" to confirm.'
        label='Type "DELETE" to confirm'
        placeholder="DELETE"
        confirmLabel="Delete Account"
        confirmVariant="danger"
        validate={(value) =>
          value === "DELETE" ? null : 'Type "DELETE" exactly to confirm.'
        }
        onConfirm={() => handleDeleteAccount()}
        onCancel={() => setDeleteAccountOpen(false)}
      />
    </div>
  );
}

function formatTokenShort(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2).replace(/\.?0+$/, "")}M`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(n);
}

function formatSessionDate(value: string): string {
  return new Date(value).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}
