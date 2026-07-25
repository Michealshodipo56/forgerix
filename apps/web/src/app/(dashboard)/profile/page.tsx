"use client";

import { Save, Eye, EyeOff } from "lucide-react";
import React, { useEffect, useState } from "react";

import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
} from "@/components/data-display/Card";
import { useToast } from "@/components/feedback/Toast";
import { Input } from "@/components/forms/Input";
import { Button } from "@/components/foundation/Button";
import { AvatarUpload } from "@/components/profile/AvatarUpload";
import { SessionList } from "@/components/profile/SessionList";
import { profileApi } from "@/lib/api/profile";
import { useAuth } from "@/lib/auth";

import styles from "./page.module.css";

export default function ProfilePage() {
  const { user, refreshUser, updateProfile } = useAuth();
  const { toast } = useToast();

  const [profileData, setProfileData] = useState({
    name: "",
    email: "",
  });
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (user) {
      setProfileData({
        name: user.name,
        email: user.email,
      });
    }
  }, [user]);

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    try {
      await updateProfile({
        name: profileData.name,
        email: profileData.email,
      });
      toast({ title: "Profile updated successfully", variant: "success" });
    } catch {
      toast({ title: "Failed to update profile", variant: "error" });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async () => {
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      toast({ title: "New passwords do not match", variant: "error" });
      return;
    }

    setSavingPassword(true);
    try {
      await profileApi.changePassword(
        passwordData.currentPassword,
        passwordData.newPassword,
      );
      setPasswordData({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
      });
      toast({ title: "Password changed successfully", variant: "success" });
    } catch (err) {
      toast({
        title: err instanceof Error ? err.message : "Failed to change password",
        variant: "error",
      });
    } finally {
      setSavingPassword(false);
    }
  };

  const handleAvatarUpload = async (file: File) => {
    try {
      await profileApi.uploadAvatar(file);
      await refreshUser();
      toast({ title: "Avatar updated", variant: "success" });
    } catch (err) {
      toast({
        title: err instanceof Error ? err.message : "Failed to upload avatar",
        variant: "error",
      });
      throw err;
    }
  };

  const handleAvatarRemove = async () => {
    try {
      await profileApi.deleteAvatar();
      await refreshUser();
      toast({ title: "Avatar removed", variant: "success" });
    } catch {
      toast({ title: "Failed to remove avatar", variant: "error" });
      throw new Error("Failed to remove avatar");
    }
  };

  if (!user) return null;

  return (
    <div className={styles.container}>
      <header className={styles.header}>
        <h1 className={styles.title}>Profile</h1>
        <p className={styles.subtitle}>
          Manage your personal information, avatar, and active sessions
        </p>
      </header>

      <div className={styles.grid}>
        <Card>
          <CardHeader>
            <CardTitle>Profile photo</CardTitle>
          </CardHeader>
          <CardContent>
            <AvatarUpload
              name={user.name}
              avatarUrl={user.avatarUrl}
              onUpload={handleAvatarUpload}
              onRemove={handleAvatarRemove}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Personal information</CardTitle>
          </CardHeader>
          <CardContent className={styles.section}>
            <div className={styles.formGrid}>
              <Input
                label="Full name"
                value={profileData.name}
                onChange={(e) =>
                  setProfileData((prev) => ({ ...prev, name: e.target.value }))
                }
              />
              <Input
                label="Email address"
                type="email"
                value={profileData.email}
                onChange={(e) =>
                  setProfileData((prev) => ({ ...prev, email: e.target.value }))
                }
              />
            </div>
            <div className={styles.actions}>
              <Button onClick={handleSaveProfile} disabled={savingProfile}>
                <Save size={16} />
                {savingProfile ? "Saving..." : "Save changes"}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Change password</CardTitle>
          </CardHeader>
          <CardContent className={styles.section}>
            <div className={styles.formGrid}>
              <Input
                label="Current password"
                type={showPassword ? "text" : "password"}
                value={passwordData.currentPassword}
                onChange={(e) =>
                  setPasswordData((prev) => ({
                    ...prev,
                    currentPassword: e.target.value,
                  }))
                }
              />
              <Input
                label="New password"
                type={showPassword ? "text" : "password"}
                value={passwordData.newPassword}
                onChange={(e) =>
                  setPasswordData((prev) => ({
                    ...prev,
                    newPassword: e.target.value,
                  }))
                }
              />
              <Input
                label="Confirm new password"
                type={showPassword ? "text" : "password"}
                value={passwordData.confirmPassword}
                onChange={(e) =>
                  setPasswordData((prev) => ({
                    ...prev,
                    confirmPassword: e.target.value,
                  }))
                }
              />
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              {showPassword ? "Hide" : "Show"} passwords
            </Button>
            <div className={styles.actions}>
              <Button
                onClick={handleChangePassword}
                disabled={savingPassword}
              >
                {savingPassword ? "Updating..." : "Update password"}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <SessionList />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
