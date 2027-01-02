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
  /** Full original idea/brief used as AI context — not shown as the display description. */
  prompt?: string;
  status: 'draft' | 'generating' | 'completed' | 'failed';
  progress: number;
  createdAt: string;
  updatedAt: string;
  userId: string;
  techPreferences?: Record<string, unknown>;
  memory?: ProjectMemory;
  scaleTarget?: string;
  documentsCount: number;
  /** Number of times generation has run for this project. */
  generationCount?: number;
  lastGeneratedAt?: string;
}

export interface CreateProjectInput {
  name: string;
  description: string;
  techPreferences?: Record<string, unknown>;
  scaleTarget?: "small" | "medium" | "large" | "enterprise";
}

export type GenerationJobStatus = "queued" | "running" | "completed" | "failed" | "cancelled";

export interface ProjectGenerationJob {
  jobId: string;
  projectId: string;
  status: GenerationJobStatus;
  currentAgent?: string;
  activeAgents?: string[];
  completedAgents: string[];
  failedAgents: string[];
  enabledAgents?: string[];
  progress: number;
  totalTokens: number;
  message?: string;
  error?: string;
  timestamp: string;
  startedAt?: string;
  updatedAt?: string;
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

import { getApiBaseUrl, MutationDeliveryUncertainError, MutationNoHostError } from "./api/base-url";
import { getBearerToken } from "./api/client";

type ApiProjectRow = Project & { title?: string };

function normalizeApiProject(row: ApiProjectRow): Project {
  return {
    ...row,
    name: row.name || row.title || "Untitled",
    documentsCount: row.documentsCount ?? 0,
    progress: row.progress ?? 0,
  };
}

function unwrapProjectPayload(data: { project: ApiProjectRow } | ApiProjectRow): Project {
  const row =
    data && typeof data === "object" && "project" in data
      ? data.project
      : (data as ApiProjectRow);
  return normalizeApiProject(row);
}

class ProjectsAPI {
  private async request<T = unknown>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const token = await getBearerToken();

    let response: Response;
    try {
      response = await fetch(`${getApiBaseUrl()}${endpoint}`, {
        ...options,
        credentials: "include",
        headers: {
          ...(options.body !== undefined
            ? { "Content-Type": "application/json" }
            : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...options.headers,
        },
      });
    } catch (error) {
      if (error instanceof MutationDeliveryUncertainError || error instanceof MutationNoHostError) throw error;
      throw new Error(
        process.env.NODE_ENV === "production"
          ? "Could not reach the API. Check that NEXT_PUBLIC_API_URL points to the live backend (e.g. https://forgerix-api.145-241-223-113.nip.io/api/v1)."
          : "Could not reach the API server. Start the backend with `npm run dev:api` (port 3001) and ensure the web app is running.",
      );
    }

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) {
      if (response.redirected || response.url.includes("/login")) {
        throw new Error("Your session has expired. Please sign in again.");
      }

      const bodyText = await response.text().catch(() => "");
      const proxyFailure =
        response.status >= 500 &&
        (!bodyText.trim() ||
          /internal server error/i.test(bodyText) ||
          bodyText.startsWith("<!DOCTYPE") ||
          bodyText.startsWith("<html"));

      if (proxyFailure) {
        throw new Error(
          process.env.NODE_ENV === "production"
            ? "The frontend cannot reach the API. On Vercel set NEXT_PUBLIC_API_URL to the live API origin and NEXT_PUBLIC_USE_API_PROXY=false, then redeploy."
            : "The API server is not running. Start it with `npm run dev:api` (port 3001), then try again.",
        );
      }

      throw new Error(
        process.env.NODE_ENV === "production"
          ? `API returned an unexpected response (${response.status}). Verify NEXT_PUBLIC_API_URL and that you are signed in.`
          : `API returned an unexpected response (${response.status}). Start the backend with \`npm run dev:api\` and ensure you are signed in.`,
      );
    }

    if (!response.ok) {
      const error = await response.json().catch(() => ({ message: "An error occurred" })) as {
        message?: string;
        error?: string;
        details?: unknown;
      };
      const detail =
        typeof error.details === "string"
          ? error.details
          : Array.isArray(error.details)
            ? error.details
                .map((d: { path?: string; message?: string }) =>
                  d?.path ? `${d.path}: ${d.message}` : d?.message,
                )
                .filter(Boolean)
                .join("; ")
            : "";
      const msg = [error.error || error.message || response.statusText, detail]
        .filter(Boolean)
        .join(" — ");

      // On 401: progressively retry with fresh tokens before giving up.
      if (response.status === 401) {
        const retryDelays = [500, 1200, 2500];
        for (const delay of retryDelays) {
          await new Promise((r) => setTimeout(r, delay));
          try {
            const { getBearerToken: freshToken } = await import("./api/client");
            const freshJwt = await freshToken();
            if (freshJwt) {
              const retryResponse = await fetch(`${getApiBaseUrl()}${endpoint}`, {
                ...options,
                credentials: "include",
                headers: {
                  "Content-Type": "application/json",
                  Authorization: `Bearer ${freshJwt}`,
                  ...options.headers,
                },
              });
              if (retryResponse.ok) {
                return retryResponse.json() as T;
              }
              // If 401 again loop to next attempt
              const retryErr = await retryResponse.json().catch(() => ({})) as { error?: string };
              if (retryResponse.status !== 401) {
                throw new Error(retryErr.error || retryResponse.statusText);
              }
            }
          } catch (retryEx) {
            if ((retryEx as Error)?.message && !(retryEx as Error).message.includes('401')) {
              throw retryEx;
            }
          }
        }
        // All retries exhausted
        throw new Error(
          "Could not authenticate request after multiple attempts. If the problem persists, sign out and sign back in.",
        );
      }

      throw new Error(msg);
    }

    return response.json() as T;
  }

  async getProjects(): Promise<Project[]> {
    // The project list is live state (new jobs appear immediately and their
    // status/progress changes in the background). Caching it caused an older
    // in-flight dashboard request to overwrite a just-created project with an
    // empty 30-second snapshot. Always fetch the authoritative list.
    const data = await this.request<{ projects?: ApiProjectRow[] } | ApiProjectRow[]>(
      "/projects",
    );
    const rows = Array.isArray(data) ? data : data.projects ?? [];
    return rows.map(normalizeApiProject);
  }

  async getProject(id: string): Promise<Project> {
    const data = await this.request<{ project: ApiProjectRow } | ApiProjectRow>(
      `/projects/${id}`,
    );
    const project = unwrapProjectPayload(data);
    return project;
  }

  async createProject(data: CreateProjectInput): Promise<Project> {
    const title = (data.name || "").trim().slice(0, 256) || "Untitled Project";
    const result = await this.request<{ project: Project } | Project>("/projects", {
      method: "POST",
      body: JSON.stringify({
        title,
        name: title,
        description: (data.description || "").trim(),
        techPreferences: data.techPreferences ?? {},
        scaleTarget: data.scaleTarget ?? "medium",
      }),
    });
    return unwrapProjectPayload(result as { project: ApiProjectRow } | ApiProjectRow);
  }

  async updateProject(id: string, data: Partial<CreateProjectInput>): Promise<Project> {
    const result = await this.request<{ project: ApiProjectRow } | ApiProjectRow>(
      `/projects/${id}`,
      {
        method: "PATCH",
        body: JSON.stringify(data),
      },
    );
    return unwrapProjectPayload(result);
  }

  async deleteProject(id: string): Promise<void> {
    await this.request<void>(`/projects/${id}`, {
      method: "DELETE",
    });
  }

  async duplicateProject(id: string): Promise<Project> {
    const result = await this.request<Project>(`/projects/${id}/duplicate`, {
      method: "POST",
    });
    return result;
  }

  async startGeneration(
    id: string,
    options?: {
      aiProvider?: string;
      aiModel?: string;
      enabledAgents?: string[];
      agentModels?: Record<string, string>;
      apiKey?: string;
    }
  ): Promise<{ jobId: string }> {
    return this.request<{ jobId: string }>(`/projects/${id}/generate`, {
      method: "POST",
      body: JSON.stringify(options || {}),
    });
  }

  async cancelGeneration(jobId: string): Promise<void> {
    await this.request(`/generation/${jobId}/cancel`, { method: "POST" });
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

  async getProjectDocuments(
    id: string,
    _options?: { skipCache?: boolean },
  ): Promise<ProjectDocument[]> {
    const data = await this.request<{ data?: ProjectDocument[] } | ProjectDocument[]>(
      `/projects/${id}/documents`,
    );
    const documents = Array.isArray(data) ? data : data?.data;
    if (!Array.isArray(documents)) throw new Error("Invalid project documents response.");
    return documents;
  }

  async getProjectGeneration(id: string): Promise<{ job: ProjectGenerationJob | null }> {
    return this.request(`/projects/${id}/generation`);
  }

  async getDocument(_projectId: string, documentId: string): Promise<ProjectDocument> {
    const result = await this.request<ProjectDocument | { data: ProjectDocument }>(`/documents/${documentId}`);
    return "data" in result ? result.data : result;
  }

  async updateDocument(
    documentId: string,
    data: { content?: string; title?: string }
  ): Promise<ProjectDocument> {
    const result = await this.request<ProjectDocument | { data: ProjectDocument }>(`/documents/${documentId}`, {
      method: "PATCH",
      body: JSON.stringify(data),
    });
    return "data" in result ? result.data : result;
  }

  async getVersionHistory(projectId: string, documentType: string, title?: string): Promise<ProjectDocument[]> {
    const result = await this.request<ProjectDocument[] | { data?: ProjectDocument[] }>(
      `/projects/${projectId}/documents/${documentType}/history${title ? "?title=" + encodeURIComponent(title) : ""}`
    );
    return Array.isArray(result) ? result : result.data ?? [];
  }

  async restoreDocumentVersion(documentId: string): Promise<ProjectDocument> {
    const result = await this.request<ProjectDocument | { data: ProjectDocument }>(`/documents/${documentId}/restore`, {
      method: "POST",
    });
    return "data" in result ? result.data : result;
  }
}

export const projectsAPI = new ProjectsAPI();
