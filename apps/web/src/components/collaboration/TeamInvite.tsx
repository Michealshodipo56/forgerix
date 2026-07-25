"use client";

import { Plus, Mail, X, Check, Copy, Users } from "lucide-react";
import React, { useState } from "react";

import { Modal } from "@/components/feedback/Modal";
import { useToast } from "@/components/feedback/Toast";
import { Input } from "@/components/forms/Input";
import { Badge } from "@/components/foundation/Badge";
import { Button } from "@/components/foundation/Button";

import styles from "./TeamInvite.module.css";

interface TeamInviteProps {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
}

interface InviteData {
  email: string;
  role: "viewer" | "editor" | "admin";
}

const ROLES = [
  {
    value: "viewer" as const,
    label: "Viewer",
    description: "Can view projects and documents",
    permissions: ["View projects", "View documents", "Export documents"],
  },
  {
    value: "editor" as const,
    label: "Editor", 
    description: "Can edit projects and documents",
    permissions: ["All Viewer permissions", "Edit documents", "Create projects", "Generate blueprints"],
  },
  {
    value: "admin" as const,
    label: "Admin",
    description: "Full access to all features",
    permissions: ["All Editor permissions", "Manage team members", "Billing & settings", "Delete projects"],
  },
];

export function TeamInvite({ isOpen, onClose, projectId }: TeamInviteProps) {
  const { toast } = useToast();
  const showToast = (title: string, variant: "default" | "success" | "error" = "default") => {
    toast({ title, variant });
  };

  const [invites, setInvites] = useState<InviteData[]>([{ email: "", role: "editor" }]);
  const [selectedRole, setSelectedRole] = useState<"viewer" | "editor" | "admin">("editor");
  const [inviteLink, setInviteLink] = useState<string>("");
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<"email" | "link">("email");

  const addInvite = () => {
    setInvites([...invites, { email: "", role: selectedRole }]);
  };

  const removeInvite = (index: number) => {
    setInvites(invites.filter((_, i) => i !== index));
  };

  const updateInvite = (index: number, field: keyof InviteData, value: string) => {
    const updated = invites.map((invite, i) => 
      i === index ? { ...invite, [field]: value } : invite
    );
    setInvites(updated);
  };

  const generateInviteLink = async () => {
    try {
      setLoading(true);
      
      // Mock API call - replace with actual implementation
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      const mockLink = `${window.location.origin}/invite/${projectId}?token=abc123xyz&role=${selectedRole}`;
      setInviteLink(mockLink);
      
      showToast("Invite link generated successfully", "success");
    } catch (error) {
      showToast("Failed to generate invite link", "error");
    } finally {
      setLoading(false);
    }
  };

  const copyInviteLink = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      showToast("Invite link copied to clipboard", "success");
    } catch (error) {
      showToast("Failed to copy invite link", "error");
    }
  };

  const sendInvites = async () => {
    const validInvites = invites.filter(invite => invite.email.trim() && invite.email.includes("@"));
    
    if (validInvites.length === 0) {
      showToast("Please enter at least one valid email address", "error");
      return;
    }

    try {
      setLoading(true);
      
      // Mock API call - replace with actual implementation
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      showToast(`${validInvites.length} invitation(s) sent successfully`, "success");
      
      // Reset form
      setInvites([{ email: "", role: "editor" }]);
      onClose();
    } catch (error) {
      showToast("Failed to send invitations", "error");
    } finally {
      setLoading(false);
    }
  };

  const getRoleColor = (role: string) => {
    switch (role) {
      case "viewer":
        return "default";
      case "editor":
        return "primary";
      case "admin":
        return "error";
      default:
        return "default";
    }
  };

  return (
    <Modal 
      isOpen={isOpen} 
      onClose={onClose}
      title=""
      className={styles.modal}
    >
      <div className={styles.container}>
        <div className={styles.header}>
          <div className={styles.headerContent}>
            <div className={styles.headerIcon}>
              <Users size={24} />
            </div>
            <div>
              <h2 className={styles.title}>Invite Team Members</h2>
              <p className={styles.subtitle}>
                Collaborate on this project by inviting team members
              </p>
            </div>
          </div>
          <Button variant="ghost" onClick={onClose}>
            <X size={20} />
          </Button>
        </div>

        {/* Invite Method Tabs */}
        <div className={styles.tabs}>
          <button
            className={`${styles.tab} ${activeTab === "email" ? styles.activeTab : ""}`}
            onClick={() => setActiveTab("email")}
          >
            <Mail size={16} />
            Email Invites
          </button>
          <button
            className={`${styles.tab} ${activeTab === "link" ? styles.activeTab : ""}`}
            onClick={() => setActiveTab("link")}
          >
            <Copy size={16} />
            Invite Link
          </button>
        </div>

        <div className={styles.content}>
          {activeTab === "email" && (
            <div className={styles.emailInvites}>
              <div className={styles.inviteList}>
                {invites.map((invite, index) => (
                  <div key={index} className={styles.inviteItem}>
                    <Input
                      type="email"
                      placeholder="colleague@company.com"
                      value={invite.email}
                      onChange={(e) => updateInvite(index, "email", e.target.value)}
                      className={styles.emailInput}
                    />
                    
                    <select
                      value={invite.role}
                      onChange={(e) => updateInvite(index, "role", e.target.value)}
                      className={styles.roleSelect}
                    >
                      {ROLES.map(role => (
                        <option key={role.value} value={role.value}>
                          {role.label}
                        </option>
                      ))}
                    </select>

                    {invites.length > 1 && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => removeInvite(index)}
                        className={styles.removeButton}
                      >
                        <X size={16} />
                      </Button>
                    )}
                  </div>
                ))}
              </div>

              <Button
                variant="outline"
                onClick={addInvite}
                className={styles.addButton}
              >
                <Plus size={16} />
                Add another
              </Button>
            </div>
          )}

          {activeTab === "link" && (
            <div className={styles.linkInvite}>
              <div className={styles.roleSelection}>
                <label className={styles.roleLabel}>
                  Select role for invited members:
                </label>
                <div className={styles.roleOptions}>
                  {ROLES.map(role => (
                    <button
                      key={role.value}
                      className={`${styles.roleOption} ${
                        selectedRole === role.value ? styles.selectedRole : ""
                      }`}
                      onClick={() => setSelectedRole(role.value)}
                    >
                      <div className={styles.roleOptionHeader}>
                        <Badge variant={getRoleColor(role.value)}>
                          {role.label}
                        </Badge>
                      </div>
                      <p className={styles.roleOptionDescription}>
                        {role.description}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              {inviteLink ? (
                <div className={styles.generatedLink}>
                  <label className={styles.linkLabel}>Invite Link:</label>
                  <div className={styles.linkContainer}>
                    <Input
                      value={inviteLink}
                      readOnly
                      className={styles.linkInput}
                    />
                    <Button
                      variant="outline"
                      onClick={copyInviteLink}
                      className={styles.copyButton}
                    >
                      <Copy size={16} />
                      Copy
                    </Button>
                  </div>
                  <p className={styles.linkNote}>
                    This link will expire in 7 days. Anyone with this link can join as a {selectedRole}.
                  </p>
                </div>
              ) : (
                <Button
                  onClick={generateInviteLink}
                  disabled={loading}
                  className={styles.generateButton}
                >
                  {loading ? "Generating..." : "Generate Invite Link"}
                </Button>
              )}
            </div>
          )}

          {/* Role Permissions */}
          <div className={styles.roleInfo}>
            <h4 className={styles.roleInfoTitle}>Role Permissions</h4>
            <div className={styles.rolesList}>
              {ROLES.map(role => (
                <div key={role.value} className={styles.roleDetails}>
                  <div className={styles.roleHeader}>
                    <Badge variant={getRoleColor(role.value)}>
                      {role.label}
                    </Badge>
                    <span className={styles.roleDescription}>
                      {role.description}
                    </span>
                  </div>
                  <ul className={styles.permissionsList}>
                    {role.permissions.map(permission => (
                      <li key={permission} className={styles.permissionItem}>
                        <Check size={14} className={styles.checkIcon} />
                        {permission}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className={styles.actions}>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          
          {activeTab === "email" && (
            <Button
              onClick={sendInvites}
              disabled={loading || invites.every(invite => !invite.email.trim())}
            >
              {loading ? "Sending..." : `Send ${invites.filter(i => i.email.trim()).length} Invite${invites.filter(i => i.email.trim()).length !== 1 ? "s" : ""}`}
            </Button>
          )}
        </div>
      </div>
    </Modal>
  );
}