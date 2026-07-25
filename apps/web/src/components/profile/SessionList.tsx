"use client";

import { Monitor, Smartphone, Trash2 } from "lucide-react";
import React, { useCallback, useEffect, useState } from "react";

import { Badge } from "@/components/foundation/Badge";
import { Button } from "@/components/foundation/Button";
import { Spinner } from "@/components/foundation/Spinner";
import {
  profileApi,
  type UserSession,
} from "@/lib/api/profile";

import styles from "./SessionList.module.css";

function formatDate(value: string): string {
  return new Date(value).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function SessionList() {
  const [sessions, setSessions] = useState<UserSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionId, setActionId] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    setLoading(true);
    try {
      const data = await profileApi.getSessions();
      setSessions(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const revokeOne = async (sessionId: string) => {
    setActionId(sessionId);
    try {
      await profileApi.revokeSession(sessionId);
      await loadSessions();
    } finally {
      setActionId(null);
    }
  };

  const revokeOthers = async () => {
    setActionId("others");
    try {
      await profileApi.revokeOtherSessions();
      await loadSessions();
    } finally {
      setActionId(null);
    }
  };

  if (loading) {
    return (
      <div className={styles.loading}>
        <Spinner size="md" />
      </div>
    );
  }

  return (
    <div className={styles.wrapper}>
      <div className={styles.header}>
        <div>
          <h3 className={styles.title}>Active sessions</h3>
          <p className={styles.subtitle}>
            Devices currently signed in to your account
          </p>
        </div>
        {sessions.some((s) => !s.isCurrent) && (
          <Button
            variant="outline"
            size="sm"
            onClick={revokeOthers}
            disabled={actionId === "others"}
          >
            Sign out other devices
          </Button>
        )}
      </div>

      <div className={styles.list}>
        {sessions.length === 0 ? (
          <p className={styles.empty}>No active sessions found.</p>
        ) : (
          sessions.map((session) => {
            const Icon =
              session.deviceName === "Mobile device" ? Smartphone : Monitor;
            return (
              <div key={session.id} className={styles.item}>
                <div className={styles.iconWrap}>
                  <Icon size={18} />
                </div>
                <div className={styles.info}>
                  <div className={styles.row}>
                    <span className={styles.device}>{session.deviceName}</span>
                    {session.isCurrent && (
                      <Badge variant="success">Current session</Badge>
                    )}
                  </div>
                  <span className={styles.meta}>
                    {session.ipAddress} · Last active{" "}
                    {formatDate(session.lastActiveAt)}
                  </span>
                </div>
                {!session.isCurrent && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => revokeOne(session.id)}
                    disabled={actionId === session.id}
                    aria-label={`Revoke session on ${session.deviceName}`}
                  >
                    <Trash2 size={16} />
                  </Button>
                )}
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
