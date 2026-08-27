export interface ExportOptions {
  format: "markdown" | "pdf" | "json" | "zip";
  includeDocuments?: string[];
  includeMeta?: boolean;
  theme?: "light" | "dark";
  paperSize?: "A4" | "Letter";
  margins?: {
    top?: string;
    bottom?: string;
    left?: string;
    right?: string;
  };
}

export interface ExportJob {
  id: string;
  status: "pending" | "processing" | "completed" | "failed";
  format: string;
  downloadUrl?: string;
  errorMessage?: string;
  createdAt: string;
  completedAt?: string;
  expiresAt?: string;
}

export interface ExportResult {
  success: boolean;
  data?: {
    jobId: string;
    message: string;
  };
  error?: string;
}

import { getApiBaseUrl } from "./base-url";
import { getBearerToken } from "./client";

const API_BASE = getApiBaseUrl();

async function apiCall(endpoint: string, options: RequestInit = {}) {
  const token = await getBearerToken();
  
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token && { Authorization: `Bearer ${token}` }),
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `HTTP ${response.status}`);
  }

  return response.json();
}

export const exportApi = {
  /**
   * Create export job
   */
  async exportProject(projectId: string, options: ExportOptions): Promise<ExportResult> {
    return apiCall(`/projects/${projectId}/export`, {
      method: "POST",
      body: JSON.stringify(options),
    });
  },

  /**
   * Get export job status
   */
  async getExportStatus(jobId: string): Promise<{ success: boolean; data: ExportJob }> {
    return apiCall(`/exports/${jobId}`);
  },

  /**
   * Download exported file
   */
  async downloadExport(jobId: string): Promise<Blob> {
    const token = await getBearerToken();
    
    const response = await fetch(`${API_BASE}/exports/${jobId}/download`, {
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
      },
    });

    if (!response.ok) {
      throw new Error(`Download failed: ${response.status}`);
    }

    return response.blob();
  },

  /**
   * Get user's export history
   */
  async getExportHistory(page = 1, limit = 20): Promise<{
    success: boolean;
    data: {
      exports: ExportJob[];
      pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
      };
    };
  }> {
    return apiCall(`/exports?page=${page}&limit=${limit}`);
  },
};