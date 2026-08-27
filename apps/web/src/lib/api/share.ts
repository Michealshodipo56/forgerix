export interface ShareLinkOptions {
  access: "view" | "comment" | "edit";
  password?: string;
  expiresAt?: string; // ISO date string
  allowedEmails?: string[];
}

export interface ShareLink {
  id: string;
  shareToken: string;
  access: "view" | "comment" | "edit";
  expiresAt?: string;
  isActive: boolean;
  hasPassword: boolean;
  allowedEmails: string[];
  clickCount: number;
  createdAt: string;
  lastAccessedAt?: string;
}

export interface ShareLinkAnalytics {
  totalAccess: number;
  uniqueEmails: number;
  uniqueIPs: number;
  recentAccess: Array<{
    email?: string;
    ipAddress?: string;
    accessedAt: string;
  }>;
}

export interface SharedProjectInfo {
  projectTitle: string;
  projectDescription: string;
  ownerName: string;
  requiresPassword: boolean;
  hasEmailRestrictions: boolean;
  isExpired: boolean;
  isActive: boolean;
}

export interface ShareAccessInfo {
  projectId: string;
  projectTitle: string;
  projectDescription: string;
  access: "view" | "comment" | "edit";
  owner: {
    name: string;
    email: string;
  };
  isOwner: boolean;
  canEdit: boolean;
  canComment: boolean;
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

async function publicApiCall(endpoint: string, options: RequestInit = {}) {
  const response = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.error || `HTTP ${response.status}`);
  }

  return response.json();
}

export const shareApi = {
  /**
   * Create share link (authenticated)
   */
  async createShareLink(projectId: string, options: ShareLinkOptions): Promise<{
    success: boolean;
    data: ShareLink;
  }> {
    return apiCall(`/projects/${projectId}/share`, {
      method: "POST",
      body: JSON.stringify(options),
    });
  },

  /**
   * Get project share links (authenticated, owner only)
   */
  async getProjectShareLinks(projectId: string): Promise<{
    success: boolean;
    data: ShareLink[];
  }> {
    return apiCall(`/projects/${projectId}/share`);
  },

  /**
   * Update share link (authenticated, owner only)
   */
  async updateShareLink(linkId: string, updates: Partial<ShareLinkOptions & { isActive: boolean }>): Promise<{
    success: boolean;
    data: ShareLink;
  }> {
    return apiCall(`/share/${linkId}`, {
      method: "PATCH",
      body: JSON.stringify(updates),
    });
  },

  /**
   * Delete share link (authenticated, owner only)
   */
  async deleteShareLink(linkId: string): Promise<{
    success: boolean;
    message: string;
  }> {
    return apiCall(`/share/${linkId}`, {
      method: "DELETE",
    });
  },

  /**
   * Get share link analytics (authenticated, owner only)
   */
  async getShareLinkAnalytics(linkId: string): Promise<{
    success: boolean;
    data: ShareLinkAnalytics;
  }> {
    return apiCall(`/share/${linkId}/analytics`);
  },

  // Public API methods (no authentication required)

  /**
   * Get public share link info
   */
  async getSharedProjectInfo(shareToken: string): Promise<{
    success: boolean;
    data: SharedProjectInfo;
  }> {
    return publicApiCall(`/public/share/${shareToken}/info`);
  },

  /**
   * Access shared project
   */
  async accessSharedProject(shareToken: string, options: {
    password?: string;
    email?: string;
  }): Promise<{
    success: boolean;
    data: ShareAccessInfo;
  }> {
    return publicApiCall(`/public/share/${shareToken}/access`, {
      method: "POST",
      body: JSON.stringify(options),
    });
  },

  /**
   * Get shared project data
   */
  async getSharedProjectData(shareToken: string, password?: string): Promise<{
    success: boolean;
    data: {
      project: {
        id: string;
        title: string;
        description: string;
      };
      access: string;
      owner: {
        name: string;
        email: string;
      };
      permissions: {
        canEdit: boolean;
        canComment: boolean;
      };
      documents: any[];
    };
  }> {
    const url = `/public/share/${shareToken}/project${password ? `?password=${encodeURIComponent(password)}` : ''}`;
    return publicApiCall(url);
  },
};