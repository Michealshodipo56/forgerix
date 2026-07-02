"use client";

import { 
  User, 
  Bell, 
  Shield, 
  Palette, 
  Zap, 
  CreditCard,
  Download,
  Trash2,
  Eye,
  EyeOff,
  Save,
  Upload
} from "lucide-react";
import React, { useState, useEffect } from "react";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/data-display/Card";
import { useToast } from "@/components/feedback/Toast";
import { Input } from "@/components/forms/Input";
import { Badge } from "@/components/foundation/Badge";
import { Button } from "@/components/foundation/Button";
import { useAuth } from "@/lib/auth";

import styles from "./page.module.css";

type SettingsTab = "profile" | "preferences" | "notifications" | "security" | "billing" | "data";

interface UserPreferences {
  theme: "light" | "dark" | "system";
  defaultAiProvider: "openai" | "anthropic" | "openrouter";
  defaultModel: string;
  autoSave: boolean;
  notifications: {
    email: boolean;
    push: boolean;
    generationComplete: boolean;
    weeklyReport: boolean;
  };
  privacy: {
    profilePublic: boolean;
    shareUsageData: boolean;
  };
}

const defaultPreferences: UserPreferences = {
  theme: "system",
  defaultAiProvider: "openai",
  defaultModel: "gpt-4",
  autoSave: true,
  notifications: {
    email: true,
    push: true,
    generationComplete: true,
    weeklyReport: false,
  },
  privacy: {
    profilePublic: false,
    shareUsageData: true,
  },
};

export default function SettingsPage() {
  const { user, updateProfile } = useAuth();
  const { toast } = useToast();

  const showToast = (title: string, variant: "default" | "success" | "error" = "default") => {
    toast({ title, variant });
  };
  const [activeTab, setActiveTab] = useState<SettingsTab>("profile");
  const [loading, setSaving] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  // Form states
  const [profileData, setProfileData] = useState({
    name: user?.name || "",
    email: user?.email || "",
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  
  const [preferences, setPreferences] = useState<UserPreferences>(defaultPreferences);

  useEffect(() => {
    // Load user preferences from localStorage or API
    const savedPrefs = localStorage.getItem("user-preferences");
    if (savedPrefs) {
      try {
        const parsed = JSON.parse(savedPrefs) as Partial<UserPreferences>;
        setPreferences({ ...defaultPreferences, ...parsed });
      } catch (error) {
        console.error("Failed to parse saved preferences:", error);
      }
    }
  }, []);

  const handleSaveProfile = async () => {
    if (profileData.newPassword && profileData.newPassword !== profileData.confirmPassword) {
      showToast("Passwords don't match", "error");
      return;
    }

    try {
      setSaving(true);
      await updateProfile({
        name: profileData.name,
        email: profileData.email,
      });
      
      setProfileData(prev => ({
        ...prev,
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      }));
      
      showToast("Profile updated successfully", "success");
    } catch (error) {
      showToast("Failed to update profile", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleSavePreferences = () => {
    try {
      setSaving(true);
      localStorage.setItem("user-preferences", JSON.stringify(preferences));
      
      // Apply theme change immediately
      if (preferences.theme !== "system") {
        document.documentElement.setAttribute("data-theme", preferences.theme);
      } else {
        document.documentElement.removeAttribute("data-theme");
      }
      
      showToast("Preferences saved successfully", "success");
    } catch (error) {
      showToast("Failed to save preferences", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleExportData = () => {
    const userData = {
      profile: user,
      preferences,
      exportDate: new Date().toISOString(),
    };
    
    const dataStr = JSON.stringify(userData, null, 2);
    const dataBlob = new Blob([dataStr], { type: "application/json" });
    const url = URL.createObjectURL(dataBlob);
    
    const link = document.createElement("a");
    link.href = url;
    link.download = `promptforge-data-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    
    showToast("Data exported successfully", "success");
  };

  const handleDeleteAccount = () => {
    const confirmation = prompt(
      'To delete your account, type "DELETE" in the box below:'
    );
    
    if (confirmation !== "DELETE") {
      return;
    }

    if (!confirm("This action cannot be undone. Are you absolutely sure?")) {
      return;
    }

    try {
      // In real implementation, call delete account API
      showToast("Account deletion feature coming soon", "default");
    } catch (error) {
      showToast("Failed to delete account", "error");
    }
  };

  const tabs = [
    { id: "profile", label: "Profile", icon: <User size={16} /> },
    { id: "preferences", label: "Preferences", icon: <Palette size={16} /> },
    { id: "notifications", label: "Notifications", icon: <Bell size={16} /> },
    { id: "security", label: "Security", icon: <Shield size={16} /> },
    { id: "billing", label: "Billing", icon: <CreditCard size={16} /> },
    { id: "data", label: "Data & Privacy", icon: <Download size={16} /> },
  ];

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Settings</h1>
        <p className={styles.subtitle}>
          Manage your account settings and preferences
        </p>
      </div>

      <div className={styles.content}>
        <div className={styles.sidebar}>
          <nav className={styles.nav}>
            {tabs.map((tab) => (
              <button
                key={tab.id}
                className={`${styles.navItem} ${
                  activeTab === tab.id ? styles.activeNavItem : ""
                }`}
                onClick={() => setActiveTab(tab.id as SettingsTab)}
              >
                {tab.icon}
                {tab.label}
              </button>
            ))}
          </nav>
        </div>

        <div className={styles.main}>
          {activeTab === "profile" && (
            <Card>
              <CardHeader>
                <CardTitle>Profile Information</CardTitle>
              </CardHeader>
              <CardContent className={styles.section}>
                <div className={styles.formGrid}>
                  <Input
                    label="Full Name"
                    value={profileData.name}
                    onChange={(e) => setProfileData(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Enter your full name"
                  />
                  <Input
                    label="Email Address"
                    type="email"
                    value={profileData.email}
                    onChange={(e) => setProfileData(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="Enter your email"
                  />
                </div>

                <div className={styles.passwordSection}>
                  <h4 className={styles.subsectionTitle}>Change Password</h4>
                  <div className={styles.formGrid}>
                    <Input
                      label="Current Password"
                      type={showPassword ? "text" : "password"}
                      value={profileData.currentPassword}
                      onChange={(e) => setProfileData(prev => ({ ...prev, currentPassword: e.target.value }))}
                      placeholder="Enter current password"
                    />
                    <Input
                      label="New Password"
                      type={showPassword ? "text" : "password"}
                      value={profileData.newPassword}
                      onChange={(e) => setProfileData(prev => ({ ...prev, newPassword: e.target.value }))}
                      placeholder="Enter new password"
                    />
                    <Input
                      label="Confirm New Password"
                      type={showPassword ? "text" : "password"}
                      value={profileData.confirmPassword}
                      onChange={(e) => setProfileData(prev => ({ ...prev, confirmPassword: e.target.value }))}
                      placeholder="Confirm new password"
                    />
                  </div>
                  
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowPassword(!showPassword)}
                    className={styles.togglePassword}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    {showPassword ? "Hide" : "Show"} Passwords
                  </Button>
                </div>

                <div className={styles.actions}>
                  <Button onClick={handleSaveProfile} disabled={loading}>
                    <Save size={16} />
                    {loading ? "Saving..." : "Save Changes"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === "preferences" && (
            <Card>
              <CardHeader>
                <CardTitle>Application Preferences</CardTitle>
              </CardHeader>
              <CardContent className={styles.section}>
                <div className={styles.preferenceGroup}>
                  <h4 className={styles.subsectionTitle}>Appearance</h4>
                  <div className={styles.formField}>
                    <label className={styles.label}>Theme</label>
                    <select
                      value={preferences.theme}
                      onChange={(e) => setPreferences(prev => ({ 
                        ...prev, 
                        theme: e.target.value as "light" | "dark" | "system" 
                      }))}
                      className={styles.select}
                    >
                      <option value="light">Light</option>
                      <option value="dark">Dark</option>
                      <option value="system">System</option>
                    </select>
                  </div>
                </div>

                <div className={styles.preferenceGroup}>
                  <h4 className={styles.subsectionTitle}>AI Generation</h4>
                  <div className={styles.formField}>
                    <label className={styles.label}>Default AI Provider</label>
                    <select
                      value={preferences.defaultAiProvider}
                      onChange={(e) => setPreferences(prev => ({ 
                        ...prev, 
                        defaultAiProvider: e.target.value as "openai" | "anthropic" | "openrouter"
                      }))}
                      className={styles.select}
                    >
                      <option value="openai">OpenAI</option>
                      <option value="anthropic">Anthropic</option>
                      <option value="openrouter">OpenRouter</option>
                    </select>
                  </div>
                  
                  <div className={styles.formField}>
                    <label className={styles.label}>Default Model</label>
                    <select
                      value={preferences.defaultModel}
                      onChange={(e) => setPreferences(prev => ({ 
                        ...prev, 
                        defaultModel: e.target.value 
                      }))}
                      className={styles.select}
                    >
                      <option value="gpt-4">GPT-4</option>
                      <option value="gpt-3.5-turbo">GPT-3.5 Turbo</option>
                      <option value="claude-3-opus">Claude 3 Opus</option>
                      <option value="claude-3-sonnet">Claude 3 Sonnet</option>
                    </select>
                  </div>
                </div>

                <div className={styles.preferenceGroup}>
                  <h4 className={styles.subsectionTitle}>Editor</h4>
                  <div className={styles.checkboxField}>
                    <input
                      type="checkbox"
                      id="autoSave"
                      checked={preferences.autoSave}
                      onChange={(e) => setPreferences(prev => ({ 
                        ...prev, 
                        autoSave: e.target.checked 
                      }))}
                      className={styles.checkbox}
                    />
                    <label htmlFor="autoSave" className={styles.checkboxLabel}>
                      Auto-save documents while editing
                    </label>
                  </div>
                </div>

                <div className={styles.actions}>
                  <Button onClick={handleSavePreferences} disabled={loading}>
                    <Save size={16} />
                    {loading ? "Saving..." : "Save Preferences"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === "notifications" && (
            <Card>
              <CardHeader>
                <CardTitle>Notification Preferences</CardTitle>
              </CardHeader>
              <CardContent className={styles.section}>
                <div className={styles.preferenceGroup}>
                  <h4 className={styles.subsectionTitle}>Email Notifications</h4>
                  <div className={styles.checkboxField}>
                    <input
                      type="checkbox"
                      id="emailNotifications"
                      checked={preferences.notifications.email}
                      onChange={(e) => setPreferences(prev => ({ 
                        ...prev, 
                        notifications: { ...prev.notifications, email: e.target.checked }
                      }))}
                      className={styles.checkbox}
                    />
                    <label htmlFor="emailNotifications" className={styles.checkboxLabel}>
                      Enable email notifications
                    </label>
                  </div>
                  
                  <div className={styles.checkboxField}>
                    <input
                      type="checkbox"
                      id="generationComplete"
                      checked={preferences.notifications.generationComplete}
                      onChange={(e) => setPreferences(prev => ({ 
                        ...prev, 
                        notifications: { ...prev.notifications, generationComplete: e.target.checked }
                      }))}
                      className={styles.checkbox}
                    />
                    <label htmlFor="generationComplete" className={styles.checkboxLabel}>
                      Notify when generation completes
                    </label>
                  </div>
                  
                  <div className={styles.checkboxField}>
                    <input
                      type="checkbox"
                      id="weeklyReport"
                      checked={preferences.notifications.weeklyReport}
                      onChange={(e) => setPreferences(prev => ({ 
                        ...prev, 
                        notifications: { ...prev.notifications, weeklyReport: e.target.checked }
                      }))}
                      className={styles.checkbox}
                    />
                    <label htmlFor="weeklyReport" className={styles.checkboxLabel}>
                      Weekly usage report
                    </label>
                  </div>
                </div>

                <div className={styles.actions}>
                  <Button onClick={handleSavePreferences} disabled={loading}>
                    <Save size={16} />
                    {loading ? "Saving..." : "Save Notifications"}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === "security" && (
            <Card>
              <CardHeader>
                <CardTitle>Security & Privacy</CardTitle>
              </CardHeader>
              <CardContent className={styles.section}>
                <div className={styles.securityItem}>
                  <div className={styles.securityInfo}>
                    <h4>Two-Factor Authentication</h4>
                    <p>Add an extra layer of security to your account</p>
                  </div>
                  <Badge variant="default">Not Enabled</Badge>
                  <Button variant="outline" size="sm">
                    Enable 2FA
                  </Button>
                </div>

                <div className={styles.securityItem}>
                  <div className={styles.securityInfo}>
                    <h4>Active Sessions</h4>
                    <p>Manage devices that are signed in to your account</p>
                  </div>
                  <Button variant="outline" size="sm">
                    View Sessions
                  </Button>
                </div>

                <div className={styles.securityItem}>
                  <div className={styles.securityInfo}>
                    <h4>API Keys</h4>
                    <p>Manage API keys for third-party integrations</p>
                  </div>
                  <Button variant="outline" size="sm">
                    Manage Keys
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === "billing" && (
            <Card>
              <CardHeader>
                <CardTitle>Billing & Subscription</CardTitle>
              </CardHeader>
              <CardContent className={styles.section}>
                <div className={styles.currentPlan}>
                  <div className={styles.planInfo}>
                    <h3>Free Plan</h3>
                    <p>Perfect for getting started with AI project generation</p>
                  </div>
                  <Badge variant="success">Current Plan</Badge>
                </div>

                <div className={styles.planFeatures}>
                  <h4 className={styles.subsectionTitle}>What's Included</h4>
                  <ul className={styles.featureList}>
                    <li>5 projects per month</li>
                    <li>Basic AI models</li>
                    <li>Standard export formats</li>
                    <li>Community support</li>
                  </ul>
                </div>

                <div className={styles.upgradePrompt}>
                  <h4>Need more?</h4>
                  <p>Upgrade to Pro for unlimited projects, premium AI models, and priority support.</p>
                  <Button>
                    <Zap size={16} />
                    Upgrade to Pro
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {activeTab === "data" && (
            <Card>
              <CardHeader>
                <CardTitle>Data & Privacy</CardTitle>
              </CardHeader>
              <CardContent className={styles.section}>
                <div className={styles.preferenceGroup}>
                  <h4 className={styles.subsectionTitle}>Privacy Settings</h4>
                  <div className={styles.checkboxField}>
                    <input
                      type="checkbox"
                      id="shareUsageData"
                      checked={preferences.privacy.shareUsageData}
                      onChange={(e) => setPreferences(prev => ({ 
                        ...prev, 
                        privacy: { ...prev.privacy, shareUsageData: e.target.checked }
                      }))}
                      className={styles.checkbox}
                    />
                    <label htmlFor="shareUsageData" className={styles.checkboxLabel}>
                      Share anonymized usage data to help improve PromptForge
                    </label>
                  </div>
                </div>

                <div className={styles.dataActions}>
                  <h4 className={styles.subsectionTitle}>Data Management</h4>
                  <div className={styles.actionGrid}>
                    <Button variant="outline" onClick={handleExportData}>
                      <Download size={16} />
                      Export My Data
                    </Button>
                    <Button variant="outline">
                      <Upload size={16} />
                      Import Data
                    </Button>
                  </div>
                </div>

                <div className={styles.dangerZone}>
                  <h4 className={styles.dangerTitle}>Danger Zone</h4>
                  <div className={styles.dangerItem}>
                    <div className={styles.dangerInfo}>
                      <h5>Delete Account</h5>
                      <p>Permanently delete your account and all associated data. This action cannot be undone.</p>
                    </div>
                    <Button 
                      variant="destructive" 
                      onClick={handleDeleteAccount}
                    >
                      <Trash2 size={16} />
                      Delete Account
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}