"use client";

import { useAuth } from "@/lib/auth";
import { readAccountValue, writeAccountValue } from "@/lib/accountStorage";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { useNotifications } from "@/context/NotificationsContext";
import { useProjects } from "@/context/ProjectsContext";
import { domainsApi } from "@/lib/api/domains";
import { namingApi } from "@/lib/api/naming";
import { getApiBaseUrl } from "@/lib/api/base-url";
import { readGenerationEvents } from "@/lib/generationEventStream";
import { getBearerToken } from "@/lib/api/client";
import { applyDomainChecks } from "@/lib/applyDomainChecks";
import { matchedDomainsFromCandidates } from "@/lib/brandDomains";
import type { Domain } from "@/lib/domainDecoration";
import { buildGenerationDocs, CONTENT_AGENT_DOCS, type GenerationDoc } from "@/lib/generationDocs";
import {
  projectsAPI,
  type GenerationJobStatus,
  type ProjectGenerationJob,
} from "@/lib/projects";

const STORAGE_KEY = "promptforge_generation_sessions";

export interface GenerationSession {
  projectId: string;
  jobId: string;
  idea: string;
  title: string;
  status: GenerationJobStatus;
  progress: number;
  currentAgent?: string;
  activeAgents?: string[];
  startedAt?: string;
  completedAgents: string[];
  failedAgents: string[];
  enabledAgents: string[];
  agentModels: Record<string, string>;
  documents: GenerationDoc[];
  domains: Domain[];
  tokensUsed: number;
  error?: string;
  message?: string;
}

interface PersistedSession {
  projectId: string;
  jobId: string;
  idea: string;
  title: string;
  enabledAgents: string[];
  agentModels: Record<string, string>;
}

interface StartSessionInput {
  projectId: string;
  jobId: string;
  idea: string;
  title: string;
  enabledAgents: string[];
  agentModels?: Record<string, string>;
  skipNaming?: boolean;
}

interface GenerationContextType {
  sessions: Record<string, GenerationSession>;
  getSession: (projectId: string) => GenerationSession | undefined;
  startSession: (input: StartSessionInput) => void;
  attachProject: (projectId: string) => Promise<GenerationSession | null>;
  cancelSession: (projectId: string) => Promise<void>;
}

const GenerationContext = createContext<GenerationContextType | undefined>(undefined);

function loadPersisted(accountId: string | undefined): PersistedSession[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = readAccountValue("session", STORAGE_KEY, accountId);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as PersistedSession[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function persistSessions(accountId: string | undefined, sessions: Record<string, GenerationSession>) {
  try {
    const payload: PersistedSession[] = Object.values(sessions)
      .filter((s) => s.status === "queued" || s.status === "running")
      .map((s) => ({
        projectId: s.projectId,
        jobId: s.jobId,
        idea: s.idea,
        title: s.title,
        enabledAgents: s.enabledAgents,
        agentModels: s.agentModels,
      }));
    writeAccountValue("session", STORAGE_KEY, accountId, JSON.stringify(payload));
  } catch {
    /* ignore */
  }
}

async function resolveMatchedDomains(idea: string): Promise<{ title?: string; domains: Domain[] }> {
  const { data } = await namingApi.suggest({
    idea,
    candidateCount: 8,
    randomness: "Medium",
  });
  const domains = matchedDomainsFromCandidates(data.candidates, idea);
  if (domains.length === 0) return { title: data.candidates[0]?.name, domains };

  try {
    const { data: checks } = await domainsApi.check(domains.map((domain) => domain.name));
    return {
      title: data.candidates[0]?.name,
      domains: applyDomainChecks(domains, checks),
    };
  } catch {
    return { title: data.candidates[0]?.name, domains };
  }
}

export function GenerationProvider({ children }: { children: React.ReactNode }) {
  const accountId = useAuth().user?.id;
  const { patchProjectLocal, refresh, projects } = useProjects();
  const { refreshNotifications } = useNotifications();
  const [sessions, setSessions] = useState<Record<string, GenerationSession>>({});
  const sourcesRef = useRef<Map<string, AbortController>>(new Map());
  const pollsRef = useRef<Map<string, number>>(new Map());
  const pollsInFlightRef = useRef<Set<string>>(new Set());
  const sessionsRef = useRef<Record<string, GenerationSession>>({});
  const finishingRef = useRef<Set<string>>(new Set());
  const watermarksRef = useRef(new Map<string, { timestamp: string; sequence: number }>());
  const documentFetchesRef = useRef(new Map<string, Promise<Awaited<ReturnType<typeof projectsAPI.getProjectDocuments>>>>());
  const documentCacheRef = useRef(new Map<string, { key: string; docs: Awaited<ReturnType<typeof projectsAPI.getProjectDocuments>> }>());
  const hydratedRef = useRef(false);

  useEffect(() => {
    sessionsRef.current = sessions;
  }, [sessions]);

  const updateSession = useCallback(
    (projectId: string, patch: Partial<GenerationSession> | ((prev: GenerationSession) => GenerationSession)) => {
      setSessions((prev) => {
        const current = prev[projectId];
        if (!current) return prev;
        const next = typeof patch === "function" ? patch(current) : { ...current, ...patch };
        const merged = { ...prev, [projectId]: next };
        sessionsRef.current = merged;
        persistSessions(accountId, merged);
        return merged;
      });
    },
    [accountId],
  );

  const stopListening = useCallback((projectId: string) => {
    const source = sourcesRef.current.get(projectId);
    if (source) {
      source.abort();
      sourcesRef.current.delete(projectId);
    }
    const poll = pollsRef.current.get(projectId);
    if (poll) {
      window.clearInterval(poll);
      pollsRef.current.delete(projectId);
    }
  }, []);

  const refreshDocuments = useCallback(
    async (session: GenerationSession, job: Partial<ProjectGenerationJob>, jobComplete = false) => {
      const projectId = session.projectId;
      if (job.jobId && job.jobId !== session.jobId) return;
      if (sessionsRef.current[projectId]?.jobId !== session.jobId) return;

      const timestamp = job.updatedAt ?? job.timestamp ?? "";
      const status = job.status ?? session.status;
      const fetchKey = JSON.stringify([session.jobId, status, job.completedAgents ?? session.completedAgents, job.failedAgents ?? session.failedAgents]);

      const watermark = watermarksRef.current.get(projectId);
      if (watermark && timestamp < watermark.timestamp) return;
      const sequence = (watermark?.sequence ?? 0) + 1;
      watermarksRef.current.set(projectId, { timestamp, sequence });

      const progress = job.progress ?? session.progress;
      updateSession(projectId, {
        currentAgent: job.currentAgent,
        activeAgents: job.activeAgents,
        startedAt: job.startedAt ?? session.startedAt,
        enabledAgents: job.enabledAgents?.length ? job.enabledAgents : session.enabledAgents,
        progress,
        tokensUsed: job.totalTokens ?? session.tokensUsed,
        status,
        message: job.message,
        error: job.error,
      });
      patchProjectLocal(projectId, {
        status: status === "completed" ? "completed" : status === "failed" ? "failed" : status === "cancelled" ? "draft" : "generating",
        progress,
      });

      let apiDocs: Awaited<ReturnType<typeof projectsAPI.getProjectDocuments>>;
      try {
        const cached = documentCacheRef.current.get(projectId);
        if (cached?.key === fetchKey) {
          apiDocs = cached.docs;
        } else {
          let request = documentFetchesRef.current.get(fetchKey);
          if (!request) {
            request = projectsAPI.getProjectDocuments(projectId, { skipCache: true });
            documentFetchesRef.current.set(fetchKey, request);
          }
          try {
            apiDocs = await request;
          } finally {
            if (documentFetchesRef.current.get(fetchKey) === request) documentFetchesRef.current.delete(fetchKey);
          }
        }
      } catch {
        // Keep existing documents; the next status update can retry.
        return;
      }

      if (sessionsRef.current[projectId]?.jobId !== session.jobId ||
          watermarksRef.current.get(projectId)?.sequence !== sequence) return;
      documentCacheRef.current.set(projectId, { key: fetchKey, docs: apiDocs });

      const documents = buildGenerationDocs({
        enabledAgents: job.enabledAgents?.length ? job.enabledAgents : session.enabledAgents,
        completedAgents: job.completedAgents || session.completedAgents,
        failedAgents: job.failedAgents || session.failedAgents,
        currentAgent: job.currentAgent,
        activeAgents: job.activeAgents,
        apiDocs,
        agentModels: session.agentModels,
        jobComplete,
        jobFailed: job.status === "failed" || job.status === "cancelled",
      });

      updateSession(projectId, {
        documents,
        completedAgents: job.completedAgents ?? session.completedAgents,
        failedAgents: job.failedAgents ?? session.failedAgents,
      });
    },
    [patchProjectLocal, updateSession],
  );

  const finishSession = useCallback(
    async (projectId: string, job: Partial<ProjectGenerationJob>, failed = false) => {
      if (finishingRef.current.has(projectId)) return;
      finishingRef.current.add(projectId);
      stopListening(projectId);

      const session = sessionsRef.current[projectId];
      if (session) {
        await refreshDocuments(session, job, !failed);
      }

      void refreshNotifications();
      void refresh();
    },
    [refresh, refreshDocuments, refreshNotifications, stopListening],
  );

  const connectJob = useCallback(
    (session: GenerationSession) => {
      if (sourcesRef.current.has(session.projectId)) return;

      const controller = new AbortController();
      sourcesRef.current.set(session.projectId, controller);
      const listen = async () => {
        try {
          const token = await getBearerToken();
          if (!token || controller.signal.aborted) return;
          const response = await fetch(
            `${getApiBaseUrl()}/generation/${session.jobId}/progress`,
            { headers: { Authorization: `Bearer ${token}` }, signal: controller.signal, cache: "no-store" },
          );
          await readGenerationEvents(response, (event) => {
            if (controller.signal.aborted || !event || typeof event !== "object") return;
            const update = event as ProjectGenerationJob;
            const latest = sessionsRef.current[session.projectId] || session;
            if (latest.jobId !== update.jobId || finishingRef.current.has(session.projectId)) return;
            if (update.status === "completed") {
              void finishSession(session.projectId, update, false);
            } else if (update.status === "failed" || update.status === "cancelled") {
              void finishSession(session.projectId, update, true);
            } else {
              void refreshDocuments(latest, update);
            }
          });
        } catch {
          // The independent status poll handles interruption or failover.
        } finally {
          if (sourcesRef.current.get(session.projectId) === controller) sourcesRef.current.delete(session.projectId);
        }
      };

      void listen();

      if (!pollsRef.current.has(session.projectId)) {
        const id = window.setInterval(() => {
          if (pollsInFlightRef.current.has(session.jobId)) return;
          pollsInFlightRef.current.add(session.jobId);
          void (async () => {
            try {
              const { job } = await projectsAPI.getProjectGeneration(session.projectId);
              if (!job) return;
              const latest = sessionsRef.current[session.projectId] || session;
              if (latest.jobId !== job.jobId || finishingRef.current.has(session.projectId)) return;
              if (job.status === "completed") {
                void finishSession(session.projectId, job, false);
              } else if (job.status === "failed" || job.status === "cancelled") {
                void finishSession(session.projectId, job, true);
              } else {
                void refreshDocuments(latest, job);
              }
            } catch {
              /* keep polling */
            } finally {
              pollsInFlightRef.current.delete(session.jobId);
            }
          })();
        }, 4000);
        pollsRef.current.set(session.projectId, id);
      }
    },
    [finishSession, refreshDocuments],
  );

  const startSession = useCallback(
    (input: StartSessionInput) => {
      stopListening(input.projectId);
      finishingRef.current.delete(input.projectId);
      watermarksRef.current.delete(input.projectId);
      documentCacheRef.current.delete(input.projectId);
      const previous = sessionsRef.current[input.projectId];
      const session: GenerationSession = {
        projectId: input.projectId,
        jobId: input.jobId,
        idea: input.idea,
        title: input.title,
        status: "running",
        progress: 0,
        startedAt: new Date().toISOString(),
        completedAgents: [],
        failedAgents: [],
        enabledAgents: input.enabledAgents,
        agentModels: input.agentModels || {},
        documents: buildGenerationDocs({
          enabledAgents: input.enabledAgents,
          completedAgents: [],
          failedAgents: [],
          apiDocs: [],
          agentModels: input.agentModels,
        }),
        domains: previous?.domains || [],
        tokensUsed: 0,
      };

      setSessions((prev) => {
        const next = { ...prev, [input.projectId]: session };
        sessionsRef.current = next;
        persistSessions(accountId, next);
        return next;
      });

      patchProjectLocal(input.projectId, {
        status: "generating",
        progress: 0,
      });

      connectJob(session);

      if (input.skipNaming) return;
      void (async () => {
        try {
          const { title, domains } = await resolveMatchedDomains(input.idea);
          if (title) {
            await projectsAPI.updateProject(input.projectId, { name: title });
            patchProjectLocal(input.projectId, { title, name: title });
            updateSession(input.projectId, { title });
          }
          if (domains.length > 0) {
            updateSession(input.projectId, { domains });
            try {
              const current = await projectsAPI.getProject(input.projectId);
              await projectsAPI.updateProject(input.projectId, {
                techPreferences: {
                  ...(current.techPreferences || {}),
                  suggestedDomains: domains,
                },
              });
            } catch (err) {
              console.error("Failed to save suggested domains:", err);
            }
          }
        } catch (err) {
          console.error("Naming agent failed:", err);
        }
      })();
    },
    [connectJob, patchProjectLocal, updateSession, stopListening, accountId],
  );

  const attachProject = useCallback(
    async (projectId: string): Promise<GenerationSession | null> => {
      const existing = sessionsRef.current[projectId];
      if (existing && (existing.status === "running" || existing.status === "queued")) {
        connectJob(existing);
        return existing;
      }

      try {
        const [project, gen] = await Promise.all([
          projectsAPI.getProject(projectId),
          projectsAPI.getProjectGeneration(projectId),
        ]);
        const job = gen.job;
        if (!job) return existing ?? null;

        const persisted = loadPersisted(accountId).find((s) => s.projectId === projectId);
        const enabledAgents = job.enabledAgents?.length
          ? job.enabledAgents
          : persisted?.enabledAgents?.length
          ? persisted.enabledAgents
          : CONTENT_AGENT_DOCS.map((d) => d.agentType);

        const session: GenerationSession = {
          projectId,
          jobId: job.jobId,
          idea: persisted?.idea || project.description || project.prompt || "",
          title: persisted?.title || project.title || project.name,
          status: job.status,
          progress: job.progress || 0,
          currentAgent: job.currentAgent,
        activeAgents: job.activeAgents,
          startedAt: job.startedAt,
          completedAgents: job.completedAgents || [],
          failedAgents: job.failedAgents || [],
          enabledAgents,
          agentModels: persisted?.agentModels || {},
          documents: [],
          domains: existing?.domains || [],
          tokensUsed: job.totalTokens || 0,
          error: job.error,
          message: job.message,
        };

        let apiDocs: Awaited<ReturnType<typeof projectsAPI.getProjectDocuments>> = [];
        try {
          apiDocs = await projectsAPI.getProjectDocuments(projectId, { skipCache: true });
        } catch {
          apiDocs = [];
        }
        session.documents = buildGenerationDocs({
          enabledAgents,
          completedAgents: job.completedAgents || [],
          failedAgents: job.failedAgents || [],
          currentAgent: job.currentAgent,
        activeAgents: job.activeAgents,
          apiDocs,
          agentModels: session.agentModels,
          jobComplete: job.status === "completed",
          jobFailed: job.status === "failed" || job.status === "cancelled",
        });

        setSessions((prev) => {
          const next = { ...prev, [projectId]: session };
          sessionsRef.current = next;
          persistSessions(accountId, next);
          return next;
        });

        if (job.status === "running" || job.status === "queued") {
          patchProjectLocal(projectId, { status: "generating", progress: job.progress });
          connectJob(session);
        }

        return session;
      } catch {
        return sessionsRef.current[projectId] ?? null;
      }
    },
    [connectJob, patchProjectLocal, accountId],
  );

  useEffect(() => {
    if (hydratedRef.current) return;
    hydratedRef.current = true;
    const persisted = loadPersisted(accountId);
    for (const item of persisted) {
      void attachProject(item.projectId);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    for (const project of projects) {
      if (project.status !== "generating") continue;
      if (sessionsRef.current[project.id]) continue;
      void attachProject(project.id);
    }
  }, [attachProject, projects]);

  useEffect(() => {
    return () => {
      sourcesRef.current.forEach((source) => source.abort());
      pollsRef.current.forEach((id) => window.clearInterval(id));
    };
  }, []);

  const cancelSession = useCallback(async (projectId: string) => {
    const session = sessionsRef.current[projectId];
    if (!session) throw new Error("No active generation found.");
    await projectsAPI.cancelGeneration(session.jobId);
    const { job } = await projectsAPI.getProjectGeneration(projectId);
    if (!job || job.jobId !== session.jobId) throw new Error("Generation state changed. Refresh the project.");
    stopListening(projectId);
    updateSession(projectId, { status: job.status, progress: job.progress, message: "Generation stopped." });
    await refreshDocuments(session, job, job.status === "completed");
    await refresh();
  }, [refresh, refreshDocuments, stopListening, updateSession]);

  const value = useMemo<GenerationContextType>(
    () => ({
      sessions,
      getSession: (projectId: string) => sessions[projectId],
      startSession,
      attachProject,
      cancelSession,
    }),
    [attachProject, cancelSession, sessions, startSession],
  );

  return <GenerationContext.Provider value={value}>{children}</GenerationContext.Provider>;
}

export function useGeneration() {
  const context = useContext(GenerationContext);
  if (!context) {
    throw new Error("useGeneration must be used within a GenerationProvider");
  }
  return context;
}
