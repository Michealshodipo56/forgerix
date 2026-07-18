export interface MemoryFact {
  id: string;
  content: string;
  tags: string[];
  createdAt: number;
}

export interface ProjectMemory {
  schema: 1;
  facts: MemoryFact[];
  constraints: string[];
  stack: string[];
  preferences: Record<string, string>;
}

export interface Project {
  id: string;
  name: string;
  title?: string;
  description: string;
  status: 'draft' | 'generating' | 'completed' | 'failed';
  progress: number;
  createdAt: string;
  updatedAt: string;
  userId: string;
  techPreferences?: Record<string, unknown>;
  memory?: ProjectMemory;
  scaleTarget?: string;
  documentsCount: number;
  lastGeneratedAt?: string;
}

export interface CreateProjectInput {
  name: string;
  description: string;
  techPreferences?: Record<string, unknown>;
  scaleTarget?: string;
}

export interface ProjectDocument {
  id: string;
  projectId: string;
  documentType: string;
  title: string;
  content: string;
  version: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

import { getAuthToken } from "@/lib/api/client";
import { getApiBaseUrl } from "@/lib/api/base-url";

// API base URL
const API_BASE_URL = getApiBaseUrl();

class ProjectsAPI {
  private async request<T = unknown>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const token = localStorage.getItem("auth_token");
    
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        "Content-Type": "application/json",
        ...(token && { Authorization: `Bearer ${token}` }),
        ...options.headers,
      },
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: "An error occurred" })) as { message?: string };
      throw new Error(error.message || response.statusText);
    }

    return response.json() as T;
  }

  async getProjects(): Promise<Project[]> {
    return this.request<Project[]>("/projects");
  }

  async getProject(id: string): Promise<Project> {
    return this.request<Project>(`/projects/${id}`);
  }

  async createProject(data: CreateProjectInput): Promise<Project> {
    return this.request<Project>("/projects", {
      method: "POST",
      body: JSON.stringify(data),
    });
  }

  async updateProject(id: string, data: Partial<CreateProjectInput>): Promise<Project> {
    return this.request<Project>(`/projects/${id}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  async deleteProject(id: string): Promise<void> {
    return this.request<void>(`/projects/${id}`, {
      method: "DELETE",
    });
  }

  async duplicateProject(id: string): Promise<Project> {
    return this.request<Project>(`/projects/${id}/duplicate`, {
      method: "POST",
    });
  }

  async startGeneration(id: string, options?: { aiProvider?: string; aiModel?: string }): Promise<{ jobId: string }> {
    return this.request<{ jobId: string }>(`/projects/${id}/generate`, {
      method: "POST",
      body: JSON.stringify(options || {}),
    });
  }

  async addMemoryFact(
    id: string,
    content: string,
    tags: string[] = [],
  ): Promise<{ fact: MemoryFact; memory: ProjectMemory }> {
    return this.request(`/projects/${id}/memory/facts`, {
      method: "POST",
      body: JSON.stringify({ content, tags }),
    });
  }

  async deleteMemoryFact(id: string, factId: string): Promise<{ memory: ProjectMemory }> {
    return this.request(`/projects/${id}/memory/facts/${factId}`, {
      method: "DELETE",
    });
  }

  async updateMemory(
    id: string,
    memory: Partial<ProjectMemory>,
  ): Promise<{ memory: ProjectMemory }> {
    return this.request(`/projects/${id}/memory`, {
      method: "PUT",
      body: JSON.stringify(memory),
    });
  }

  async getProjectDocuments(id: string): Promise<ProjectDocument[]> {
    return this.request<ProjectDocument[]>(`/projects/${id}/documents`);
  }

  async getDocument(projectId: string, documentId: string): Promise<ProjectDocument> {
    return this.request<ProjectDocument>(`/projects/${projectId}/documents/${documentId}`);
  }

  async updateDocument(
    documentId: string,
    data: { content?: string; title?: string }
  ): Promise<ProjectDocument> {
    return this.request<ProjectDocument>(`/documents/${documentId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
  }

  async getVersionHistory(projectId: string, documentType: string): Promise<ProjectDocument[]> {
    return this.request<ProjectDocument[]>(
      `/projects/${projectId}/documents/${documentType}/history`
    );
  }

  async restoreDocumentVersion(documentId: string): Promise<ProjectDocument> {
    return this.request<ProjectDocument>(`/documents/${documentId}/restore`, {
      method: "POST",
    });
  }
}

export const projectsAPI = new ProjectsAPI();