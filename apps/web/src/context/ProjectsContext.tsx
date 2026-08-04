"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

import { useNotifications } from "./NotificationsContext";

export interface ProjectDocumentItem {
  id: string;
  title: string;
  iconName: string;
  status: "ready" | "generating" | "pending";
  content: string;
  color: string;
}

export interface DomainItem {
  name: string;
  price: string;
  available: boolean;
  tld: string;
}

export interface UserProject {
  id: string;
  subId: string;
  title: string;
  name: string;
  description: string;
  status: "draft" | "generating" | "completed" | "failed";
  statusText: string;
  progress: number;
  scaleTarget: "Starter" | "Medium" | "Enterprise";
  generationCount: number;
  techStack: string[];
  aiModel?: string;
  createdAt: string;
  updatedAt: string;
  documents: ProjectDocumentItem[];
  domains: DomainItem[];
}

export interface CreateProjectParams {
  idea: string;
  documents: ProjectDocumentItem[];
  domains: DomainItem[];
  scaleTarget?: "Starter" | "Medium" | "Enterprise";
  aiModel?: string;
}

interface ProjectsContextType {
  projects: UserProject[];
  isLoaded: boolean;
  addProject: (params: CreateProjectParams) => UserProject;
  getProject: (id: string) => UserProject | undefined;
  deleteProject: (id: string) => void;
  updateProject: (id: string, updates: Partial<UserProject>) => void;
  activeCount: number;
  completedCount: number;
}

const STORAGE_KEY = "promptforge_projects";

const ProjectsContext = createContext<ProjectsContextType | undefined>(undefined);

export function ProjectsProvider({ children }: { children: React.ReactNode }) {
  const [projects, setProjects] = useState<UserProject[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);
  const { addNotification } = useNotifications();

  // Load projects from localStorage on mount
  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setProjects(JSON.parse(saved) as UserProject[]);
      } else {
        // Default is empty array when user has not created any projects yet
        setProjects([]);
      }
    } catch {
      setProjects([]);
    }
    setIsLoaded(true);
  }, []);

  const addProject = useCallback(
    (params: CreateProjectParams): UserProject => {
      const rawTitle = params.idea
        .trim()
        .split(" ")
        .slice(0, 4)
        .join(" ")
        .replace(/[^a-zA-Z0-9\s]/g, "");
      const title = rawTitle ? rawTitle.charAt(0).toUpperCase() + rawTitle.slice(1) : "New AI Blueprint";

      const id = `proj_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
      const subId = `ID: PF-${Math.floor(100 + Math.random() * 900)}`;

      const newProject: UserProject = {
        id,
        subId,
        title,
        name: title,
        description: params.idea,
        status: "completed",
        statusText: "Blueprint Complete",
        progress: 100,
        scaleTarget: params.scaleTarget || "Medium",
        generationCount: 1,
        techStack: ["GPT-4o", "Next.js", "TypeScript"],
        aiModel: params.aiModel || "GPT-4o",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        documents: params.documents,
        domains: params.domains,
      };

      setProjects((prev) => {
        const updated = [newProject, ...prev];
        try {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
        } catch (e) {
          console.error("Failed to save new project", e);
        }
        return updated;
      });

      // Trigger user notifications for blueprint creation and available domains
      addNotification({
        title: "Blueprint Synthesized ✓",
        sub: `"${title}" project blueprint generated successfully!`,
        link: `/dashboard/projects/${id}`,
        type: "project",
      });

      const availableDomain = params.domains.find((d) => d.available);
      if (availableDomain) {
        addNotification({
          title: "Domain Name Available!",
          sub: `${availableDomain.name} is available for purchase at ${availableDomain.price}`,
          link: `/dashboard/projects/${id}`,
          type: "domain",
        });
      }

      return newProject;
    },
    [addNotification]
  );

  const getProject = useCallback(
    (id: string): UserProject | undefined => {
      return projects.find((p) => p.id === id);
    },
    [projects]
  );

  const deleteProject = useCallback((id: string) => {
    setProjects((prev) => {
      const updated = prev.filter((p) => p.id !== id);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch (e) {
        console.error("Failed to delete project", e);
      }
      return updated;
    });
  }, []);

  const updateProject = useCallback((id: string, updates: Partial<UserProject>) => {
    setProjects((prev) => {
      const updated = prev.map((p) =>
        p.id === id ? { ...p, ...updates, updatedAt: new Date().toISOString() } : p
      );
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      } catch (e) {
        console.error("Failed to update project", e);
      }
      return updated;
    });
  }, []);

  const activeCount = projects.filter((p) => p.status === "completed" || p.status === "generating").length;
  const completedCount = projects.filter((p) => p.status === "completed").length;

  return (
    <ProjectsContext.Provider
      value={{
        projects,
        isLoaded,
        addProject,
        getProject,
        deleteProject,
        updateProject,
        activeCount,
        completedCount,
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
