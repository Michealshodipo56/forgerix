export interface CreateShareLinkOptions {
  projectId: string;
  access: "view" | "comment" | "edit";
  password?: string;
  expiresAt?: Date;
  allowedEmails?: string[];
}

export interface ShareLinkData {
  id: string;
  shareToken: string;
  access: "view" | "comment" | "edit";
  expiresAt?: Date;
  isActive: boolean;
  hasPassword: boolean;
  allowedEmails: string[];
  clickCount: number;
  createdAt: Date;
  lastAccessedAt?: Date;
}

export interface ShareAccessInfo {
  projectId: string;
  projectTitle: string;
  projectDescription: string;
  access: "view" | "comment" | "edit";
  owner: {
    name: string | null;
    email: string | null;
  };
  isOwner: boolean;
  canEdit: boolean;
  canComment: boolean;
}

export interface ShareLinkAccessRequest {
  shareToken: string;
  password?: string;
  email?: string;
  ipAddress?: string;
  userAgent?: string;
}