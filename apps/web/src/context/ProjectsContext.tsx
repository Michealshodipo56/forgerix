"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

import { projectsAPI, type Project } from "@/lib/projects";

import { useUsage } from "./UsageContext";

export class ProjectLimitError extends Error {
  constructor(public readonly maxProjects: number) {
    super(`Free tier allows ${maxProjects} projects. Upgrade to Pro to create more.`);
    this.name = "ProjectLimitError";
  }
}

interface ProjectsContextType {
  projects: Project[];
  isLoaded: boolean;
  /** Refetch the real project list from the backend. */
  refresh: () => Promise<void>;
  /** Optimistically merge a patch into a cached project (e.g. right after a
   *  real PATCH call succeeds), avoiding a full refetch round-trip. */
  patchProjectLocal: (id: string, patch: Partial<Project>) => void;
  /** Insert a newly-created project immediately so it is visible on the
   * dashboard even while the list refresh is still in flight. */
  addProjectLocal: (project: Project) => void;
  deleteProject: (id: string) => Promise<void>;
  activeCount: number;
  completedCount: number;
  maxProjects: number;
  canCreateProject: boolean;
  projectLimitReached: boolean;
}

const ProjectsContext = createContext<ProjectsContextType | undefined>(undefined);

export function ProjectsProvider({ children }: { children: React.ReactNode }) {
  const [projects, setProjects] = useState<Project[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const { maxProjects } = useUsage();

  const refresh = useCallback(async () => {
    try {
      const data = await projectsAPI.getProjects();
      setProjects(data);
    } catch {
      // Not signed in yet, or the API isn't reachable — show an empty list
      // rather than fabricating projects that don't exist.
      setProjects([]);
    } finally {
      setIsLoaded(true);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const patchProjectLocal = useCallback((id: string, patch: Partial<Project>) => {
    setProjects((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
  }, []);

  const addProjectLocal = useCallback((project: Project) => {
    setProjects((prev) => [project, ...prev.filter((item) => item.id !== project.id)]);
  }, []);

  const deleteProject = useCallback(async (id: string) => {
    setProjects((prev) => prev.filter((p) => p.id !== id));
    try {
      await projectsAPI.deleteProject(id);
    } catch (err) {
      // Restore the project list on failure
      await refresh();
      // Provide a cleaner error message for auth failures
      if (err instanceof Error) {
        const msg = err.message.toLowerCase();
        if (msg.includes("signed in") || msg.includes("unauthorized") || msg.includes("session")) {
          throw new Error("Your session has expired. Please sign out and sign back in.");
        }
      }
      throw err;
    }
  }, [refresh]);

  const activeCount = projects.filter((p) => p.status === "completed" || p.status === "generating").length;
  const completedCount = projects.filter((p) => p.status === "completed").length;
  const projectLimitReached = false;
  const canCreateProject = !projectLimitReached;

  return (
    <ProjectsContext.Provider
      value={{
        projects,
        isLoaded,
        refresh,
        patchProjectLocal,
        addProjectLocal,
        deleteProject,
        activeCount,
        completedCount,
        maxProjects,
        canCreateProject,
        projectLimitReached,
      }}
    >
      {children}
    </ProjectsContext.Provider>
  );
}

export function useProjects() {
  const context = useContext(ProjectsContext);
  if (!context) {
    throw new Error("useProjects must be used within a ProjectsProvider");
  }
  return context;
}
