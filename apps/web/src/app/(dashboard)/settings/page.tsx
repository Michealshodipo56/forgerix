"use client";

import {
  Pencil,
  Zap,
  Shield,
  MoreVertical,
  Laptop,
  Smartphone,
  AlertTriangle,
  Check,
  Bell,
  Monitor,
} from "lucide-react";
import React, { useState, useRef, useEffect } from "react";

import { PromptModal } from "@/components/feedback/PromptModal";
import { useToast } from "@/components/feedback/Toast";
import { ChangePasswordModal } from "@/components/settings/ChangePasswordModal";
import { type AvailableModel, modelsApi } from "@/lib/api/models";
import { settingsApi } from "@/lib/api/settings";
import { useAuth } from "@/lib/auth";
import { authClient } from "@/lib/auth/client";

import styles from "./page.module.css";

interface SessionItem {
  id: string;
  device: string;
  location: string;
  icon: "laptop" | "phone";
  current?: boolean;
  loggedDate: string;
}

interface TeamMember {
  id: string;
  name: string;
  role: string;
  initials: string;
  isYou?: boolean;
}

export default function SettingsPage() {
  const { user, updateProfile } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // User Profile state
  const [profile, setProfile] = useState({
    name: user?.name || "Alex Rivera",
    role: "Senior AI Architect",
    email: user?.email || "alex.rivera@promptforge.ai",
    avatarUrl:
      user?.avatarUrl ||
      user?.image ||
      "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?q=80&w=256&auto=format&fit=crop",
  });

  const [twoFactorEnabled, setTwoFactorEnabled] = useState(true);
  const [defaultAiModel, setDefaultAiModel] = useState("");
  const [availableModels, setAvailableModels] = useState<AvailableModel[]>([]);
  const [modelsProvider, setModelsProvider] = useState<string>("none");
  const [modelsLoading, setModelsLoading] = useState(true);
  const [exportFormat, setExportFormat] = useState("Markdown (.md)");

  const [notifications, setNotifications] = useState({
    emailUpdates: true,
    desktopNotifications: true,
    projectCompletionAlerts: true,
    billingNotifications: false,
  });

  const [sessions, setSessions] = useState<SessionItem[]>([
    {
      id: "s1",
      device: "MacBook Pro",
      location: "San Francisco, USA",
      icon: "laptop",
      current: true,
      loggedDate: "Oct 24, 2023",
    },
    {
      id: "s2",
      device: "iPhone 15",
      location: "London, UK",
      icon: "phone",
      current: false,
      loggedDate: "Oct 20, 2023",
    },
  ]);

  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([
    { id: "m1", name: "Alex Rivera", role: "Owner", initials: "AR", isYou: true },
    { id: "m2", name: "Sarah Jenkins", role: "Editor", initials: "SJ" },
  ]);

  const [changePasswordOpen, setChangePasswordOpen] = useState(false);
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [deleteAccountOpen, setDeleteAccountOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const [modelsResult, settingsResult] = await Promise.all([
          modelsApi.getGeneral(),
          settingsApi.getUserSettings(),
        ]);
        if (cancelled) return;

        setAvailableModels(modelsResult.models);
        setModelsProvider(modelsResult.provider);

        const savedModel = settingsResult.data.preferences?.defaultAiModel;
        if (savedModel) {
          setDefaultAiModel(savedModel);
        } else if (modelsResult.models[0]) {
          setDefaultAiModel(modelsResult.models[0].id);
        }
      } catch (error) {
        if (!cancelled) {
          toast({ title: "Could not load available AI models", variant: "error" });
        }
      } finally {
        if (!cancelled) setModelsLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleDefaultModelChange = (modelId: string) => {
    setDefaultAiModel(modelId);
    void settingsApi
      .updateUserSettings({ preferences: { defaultAiModel: modelId } })
      .then(() => toast({ title: "Default AI model updated", variant: "success" }))
      .catch(() =>
        toast({ title: "Failed to save default AI model", variant: "error" }),
      );
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const imageUrl = URL.createObjectURL(file);
      setProfile((prev) => ({ ...prev, avatarUrl: imageUrl }));
      void updateProfile({ avatarUrl: imageUrl });
      toast({ title: "Avatar updated successfully", variant: "success" });
    }
  };

  const handleRevokeSession = (sessionId: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    toast({ title: "Session revoked successfully", variant: "success" });
  };

  const handleInviteMember = (email: string) => {
    const name = email.split("@")[0] || "New Member";
    const initials =
      name
        .split(".")
        .map((n) => n[0]?.toUpperCase())
        .join("")
        .slice(0, 2) || "NM";
    setTeamMembers((prev) => [
      ...prev,
      {
        id: `m_${Date.now()}`,
        name: name.charAt(0).toUpperCase() + name.slice(1),
        role: "Editor",
        initials,
      },
    ]);
    setInviteModalOpen(false);
    toast({ title: `Invitation sent to ${email}`, variant: "success" });
  };

  const handleDeleteAccount = async () => {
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
        accept="image/*"
        onChange={handleAvatarChange}
      />

      {/* Two-Column Cards Grid */}
      <div className={styles.cardsGrid}>
        {/* ── LEFT COLUMN ── */}
        <div className={styles.leftColumn}>
          {/* Profile Summary Card */}
          <div className={`${styles.card} ${styles.profileCard}`}>
            <div className={styles.avatarWrapper}>
              <img
                src={profile.avatarUrl}
                alt={profile.name}
                className={styles.avatarImg}
              />
              <button
                className={styles.avatarEditBtn}
                onClick={() => fileInputRef.current?.click()}
                aria-label="Edit Profile Picture"
              >
                <Pencil size={12} />
              </button>
            </div>
            <h2 className={styles.profileName}>{profile.name}</h2>
            <div className={styles.profileRole}>{profile.role}</div>
            <div className={styles.profileEmail}>{profile.email}</div>
            <button className={styles.premiumBadgeBtn}>
              <Zap size={14} fill="currentColor" />
              <span>Premium Plan</span>
            </button>
          </div>

          {/* Quota & Usage Card */}
          <div className={styles.card}>
            <div className={styles.cardHeaderRow}>
              <div className={styles.quotaHeaderTag}>
                <Zap size={14} />
                <span>QUOTA & USAGE</span>
              </div>
              <span className={styles.resetTag}>Resets Aug 1, 2026</span>
            </div>
            <div className={styles.usageLabel}>TOKENS USED</div>
            <div className={styles.usageValueRow}>
              <div>
                <span className={styles.bigTokens}>1.84M</span>{" "}
                <span className={styles.tokensMax}>of 5M tokens</span>
              </div>
              <span className={styles.planPercentBadge}>37% of plan</span>
            </div>
            <div className={styles.progressBarTrack}>
              <div className={styles.progressBarFill} style={{ width: "37%" }} />
            </div>
            <div className={styles.progressLabels}>
              <span>0</span>
              <span>5M</span>
            </div>
          </div>

          {/* Security Card */}
          <div className={styles.card}>
            <div className={styles.cardHeaderRow}>
              <div className={styles.cardTitle}>
                <Shield size={18} className={styles.cardTitleIcon} />
                <span>Security</span>
              </div>
            </div>
            <div className={styles.securityRow}>
              <div>
                <div className={styles.securityInfoTitle}>Password</div>
                <div className={styles.securityInfoSub}>Last changed 3 months ago</div>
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
                <div className={styles.securityInfoTitle}>Two-Factor Auth</div>
                <div className={styles.securityInfoSub}>Enhanced account security</div>
              </div>
              <button
                className={`${styles.toggleSwitch} ${twoFactorEnabled ? styles.toggleSwitchChecked : ""}`}
                onClick={() => setTwoFactorEnabled(!twoFactorEnabled)}
                aria-label="Toggle Two Factor Auth"
              >
                <div className={styles.toggleHandle}>
                  {twoFactorEnabled && <Check size={10} className={styles.toggleCheckIcon} />}
                </div>
              </button>
            </div>
          </div>

          {/* Danger Zone Card - Moved to left column */}
          <div className={`${styles.card} ${styles.dangerCard}`}>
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
          <div className={styles.card}>
            <div className={styles.cardHeaderRow}>
              <div className={styles.cardTitle}>
                <Monitor size={18} className={styles.cardTitleIcon} />
                <span>Workspace Settings</span>
              </div>
              <span className={styles.workspaceBadge}>Project Alpha</span>
            </div>

            <div className={styles.sectionLabel}>TEAM MEMBERS</div>
            <div className={styles.membersList}>
              {teamMembers.map((member) => (
                <div key={member.id} className={styles.memberItem}>
                  <div className={styles.memberLeft}>
                    <div
                      className={`${styles.memberAvatar} ${!member.isYou ? styles.memberAvatarAlt : ""}`}
                    >
                      {member.initials}
                    </div>
                    <div>
                      <div className={styles.memberName}>
                        {member.name}{member.isYou && " (You)"}
                      </div>
                      <div className={styles.memberRole}>{member.role}</div>
                    </div>
                  </div>
                  <button className={styles.memberActionsBtn} aria-label="Member options">
                    <MoreVertical size={16} />
                  </button>
                </div>
              ))}
            </div>

            <button
              className={styles.inviteMemberBtn}
              onClick={() => setInviteModalOpen(true)}
            >
              + Invite Member
            </button>

            <div className={styles.sectionLabel}>WORKSPACE PREFERENCES</div>
            <div className={styles.prefsGrid}>
              <div className={styles.fieldGroup}>
                <label className={styles.fieldLabel}>Default AI Model</label>
                <span className={styles.fieldHint}>
                  {modelsLoading
                    ? "Loading available models…"
                    : modelsProvider === "none" || availableModels.length === 0
                      ? "No AI provider key configured on the server"
                      : "Used for generation unless specified"}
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
                <span className={styles.fieldHint}>Preferred format for blueprints</span>
                <select
                  className={styles.selectInput}
                  value={exportFormat}
                  onChange={(e) => setExportFormat(e.target.value)}
                >
                  <option value="Markdown (.md)">Markdown (.md)</option>
                  <option value="JSON Schema (.json)">JSON Schema (.json)</option>
                  <option value="YAML (.yaml)">YAML (.yaml)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Active Sessions Card */}
          <div className={styles.card}>
            <div className={styles.cardHeaderRow}>
              <div className={styles.cardTitle}>
                <Laptop size={18} className={styles.cardTitleIcon} />
                <span>Active Sessions</span>
              </div>
            </div>
            <div className={styles.sessionsList}>
              {sessions.map((session) => (
                <div key={session.id} className={styles.sessionItem}>
                  <div className={styles.sessionLeft}>
                    <div className={styles.sessionIconBox}>
                      {session.icon === "laptop" ? (
                        <Laptop size={18} />
                      ) : (
                        <Smartphone size={18} />
                      )}
                    </div>
                    <div>
                      <div className={styles.sessionTitle}>
                        {session.device} – {session.location}
                      </div>
                      <div className={styles.sessionSub}>
                        {session.current
                          ? `Current Session • Logged in ${session.loggedDate}`
                          : `Logged in ${session.loggedDate}`}
                      </div>
                    </div>
                  </div>
                  <button
                    className={styles.revokeBtn}
                    onClick={() => handleRevokeSession(session.id)}
                  >
                    Revoke
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Notification Preferences Card */}
          <div className={styles.card}>
            <div className={styles.cardHeaderRow}>
              <div className={styles.cardTitle}>
                <Bell size={18} className={styles.cardTitleIcon} />
                <span>Notification Preferences</span>
              </div>
            </div>
            <div className={styles.notifGrid}>
              {[
                { key: "emailUpdates", label: "Email Updates" },
                { key: "desktopNotifications", label: "Desktop Notifications" },
                { key: "projectCompletionAlerts", label: "Project Completion Alerts" },
                { key: "billingNotifications", label: "Billing Notifications" },
              ].map(({ key, label }) => (
                <div key={key} className={styles.notifToggleCard}>
                  <span className={styles.notifLabel}>{label}</span>
                  <button
                    className={`${styles.toggleSwitch} ${
                      notifications[key as keyof typeof notifications] ? styles.toggleSwitchChecked : ""
                    }`}
                    onClick={() =>
                      setNotifications((prev) => ({
                        ...prev,
                        [key]: !prev[key as keyof typeof notifications],
                      }))
                    }
                    aria-label={`Toggle ${label}`}
                  >
                    <div className={styles.toggleHandle}>
                      {notifications[key as keyof typeof notifications] && (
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
        description="They'll receive an email invitation to join this workspace."
        label="Email address"
        placeholder="teammate@company.com"
        type="email"
        confirmLabel="Send Invite"
        validate={(value) =>
          /\S+@\S+\.\S+/.test(value) ? null : "Enter a valid email address."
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