"use client";

import React from "react";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/data-display/Card";
import { Input } from "@/components/forms/Input";
import { Button } from "@/components/foundation/Button";
import { Laptop, Smartphone } from "lucide-react";
import styles from "./page.module.css";

export default function SettingsPage() {
  return (
    <div className={styles.container}>
      <div>
        <h1 className="heading-1" style={{ marginBottom: "var(--spacing-2)" }}>
          Account Settings
        </h1>
        <p className="body" style={{ color: "var(--text-secondary)" }}>
          Manage your profile, preferences, and active sessions.
        </p>
      </div>

      <section className={styles.section}>
        <Card>
          <CardHeader>
            <CardTitle>Profile Details</CardTitle>
            <CardDescription>
              Update your avatar and personal information.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className={styles.avatarRow}>
              <div className={styles.avatar}>JD</div>
              <div>
                <Button
                  variant="outline"
                  size="sm"
                  style={{ marginRight: "var(--spacing-2)" }}
                >
                  Upload new avatar
                </Button>
                <Button variant="ghost" size="sm">
                  Remove
                </Button>
              </div>
            </div>

            <form
              className={styles.formGrid}
              onSubmit={(e) => e.preventDefault()}
              style={{ marginTop: "var(--spacing-4)" }}
            >
              <Input label="First Name" defaultValue="John" required />
              <Input label="Last Name" defaultValue="Doe" required />
              <div style={{ gridColumn: "1 / -1" }}>
                <Input
                  label="Email address"
                  type="email"
                  defaultValue="john@example.com"
                  required
                />
              </div>
              <div
                style={{
                  gridColumn: "1 / -1",
                  display: "flex",
                  justifyContent: "flex-end",
                  marginTop: "var(--spacing-4)",
                }}
              >
                <Button type="submit">Save Changes</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </section>

      <section className={styles.section}>
        <Card>
          <CardHeader>
            <CardTitle>Password</CardTitle>
            <CardDescription>
              Ensure your account is using a long, random password to stay
              secure.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              className={styles.formGrid}
              onSubmit={(e) => e.preventDefault()}
            >
              <div style={{ gridColumn: "1 / -1" }}>
                <Input label="Current Password" type="password" required />
              </div>
              <Input label="New Password" type="password" required />
              <Input label="Confirm New Password" type="password" required />
              <div
                style={{
                  gridColumn: "1 / -1",
                  display: "flex",
                  justifyContent: "flex-end",
                  marginTop: "var(--spacing-4)",
                }}
              >
                <Button type="submit">Update Password</Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </section>

      <section className={styles.section}>
        <Card>
          <CardHeader>
            <CardTitle>Session Management</CardTitle>
            <CardDescription>
              Manage and log out of your active sessions on other browsers and
              devices.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div>
              <div className={styles.sessionItem}>
                <div className="flex gap-4 items-center">
                  <Laptop size={24} style={{ color: "var(--text-muted)" }} />
                  <div className={styles.sessionInfo}>
                    <p className="font-medium">Mac OS • Chrome</p>
                    <div className={styles.sessionMeta}>
                      <span>San Francisco, USA</span>
                      <span>•</span>
                      <span className={styles.currentBadge}>
                        Current session
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              <div className={styles.sessionItem}>
                <div className="flex gap-4 items-center">
                  <Smartphone
                    size={24}
                    style={{ color: "var(--text-muted)" }}
                  />
                  <div className={styles.sessionInfo}>
                    <p className="font-medium">iOS • Safari</p>
                    <div className={styles.sessionMeta}>
                      <span>San Francisco, USA</span>
                      <span>•</span>
                      <span>Last active 2 days ago</span>
                    </div>
                  </div>
                </div>
                <Button variant="outline" size="sm">
                  Revoke
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className={styles.section}>
        <div className={styles.dangerZone}>
          <h3
            className="heading-3"
            style={{
              color: "var(--danger-600)",
              marginBottom: "var(--spacing-2)",
            }}
          >
            Danger Zone
          </h3>
          <p
            className="body-small"
            style={{
              color: "var(--text-secondary)",
              marginBottom: "var(--spacing-4)",
            }}
          >
            Once you delete your account, there is no going back. Please be
            certain.
          </p>
          <Button variant="destructive">Delete Account</Button>
        </div>
      </section>
    </div>
  );
}
