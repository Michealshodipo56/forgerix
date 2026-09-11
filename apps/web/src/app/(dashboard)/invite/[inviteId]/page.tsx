"use client";

import { Users, CheckCircle2, XCircle } from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";

import { useToast } from "@/components/feedback/Toast";
import { teamsApi, type InvitePreview } from "@/lib/api/teams";

import styles from "./page.module.css";

export default function InviteAcceptPage() {
  const params = useParams<{ inviteId: string }>();
  const router = useRouter();
  const { toast } = useToast();

  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [accepting, setAccepting] = useState(false);
  const [accepted, setAccepted] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        const data = await teamsApi.getInvitePreview(params.inviteId);
        if (!cancelled) setPreview(data);
      } catch (err) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : "Invite not found");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [params.inviteId]);

  const handleAccept = async () => {
    setAccepting(true);
    try {
      await teamsApi.acceptInvite(params.inviteId);
      setAccepted(true);
      toast({ title: "You've joined the workspace", variant: "success" });
      setTimeout(() => router.push("/dashboard/settings"), 1200);
    } catch (err) {
      toast({
        title: err instanceof Error ? err.message : "Failed to accept invite",
        variant: "error",
      });
    } finally {
      setAccepting(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.card}>
        {loadError ? (
          <>
            <XCircle size={40} className={styles.errorIcon} />
            <h1 className={styles.title}>Invite unavailable</h1>
            <p className={styles.subtitle}>{loadError}</p>
          </>
        ) : accepted ? (
          <>
            <CheckCircle2 size={40} className={styles.successIcon} />
            <h1 className={styles.title}>You&apos;re in!</h1>
            <p className={styles.subtitle}>
              Redirecting you to the workspace…
            </p>
          </>
        ) : preview ? (
          preview.alreadyUsed ? (
            <>
              <XCircle size={40} className={styles.errorIcon} />
              <h1 className={styles.title}>Invite already used</h1>
              <p className={styles.subtitle}>
                This invite link has already been accepted or is no longer valid.
              </p>
            </>
          ) : (
            <>
              <Users size={40} className={styles.icon} />
              <h1 className={styles.title}>Join {preview.teamName}</h1>
              <p className={styles.subtitle}>
                You&apos;ve been invited to join as{" "}
                <strong>{preview.role.charAt(0).toUpperCase() + preview.role.slice(1)}</strong>.
              </p>
              <button
                className={styles.acceptBtn}
                onClick={() => void handleAccept()}
                disabled={accepting}
              >
                {accepting ? "Joining…" : "Accept Invite"}
              </button>
            </>
          )
        ) : (
          <p className={styles.subtitle}>Loading invite…</p>
        )}
      </div>
    </div>
  );
}
