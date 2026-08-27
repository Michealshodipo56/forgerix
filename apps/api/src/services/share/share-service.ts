import bcrypt from "bcrypt";
import { eq, and } from "drizzle-orm";
import { nanoid } from "nanoid";

import { db } from "../../db";
import { shareLinks, shareAccess, projects } from "../../db/schema";
import { getUserIdentity } from "../user";

import type { 
  CreateShareLinkOptions, 
  ShareLinkData, 
  ShareAccessInfo,
  ShareLinkAccessRequest 
} from "./types";

export class ShareService {
  /**
   * Create a new share link for a project
   */
  async createShareLink(
    userId: string,
    options: CreateShareLinkOptions
  ): Promise<ShareLinkData> {
    // Verify user owns the project
    const [project] = await db
      .select()
      .from(projects)
      .where(and(
        eq(projects.id, options.projectId),
        eq(projects.userId, userId)
      ))
      .limit(1);

    if (!project) {
      throw new Error("Project not found or access denied");
    }

    // Generate unique share token
    const shareToken = nanoid(32);
    
    // Hash password if provided
    let hashedPassword: string | null = null;
    if (options.password) {
      hashedPassword = await bcrypt.hash(options.password, 10);
    }

    // Create share link
    const [shareLink] = await db
      .insert(shareLinks)
      .values({
        projectId: options.projectId,
        createdBy: userId,
        shareToken,
        access: options.access,
        password: hashedPassword,
        expiresAt: options.expiresAt,
        allowedEmails: options.allowedEmails || [],
      })
      .returning();

    return {
      id: shareLink.id,
      shareToken: shareLink.shareToken,
      access: shareLink.access,
      expiresAt: shareLink.expiresAt || undefined,
      isActive: shareLink.isActive,
      hasPassword: !!shareLink.password,
      allowedEmails: shareLink.allowedEmails as string[],
      clickCount: shareLink.clickCount,
      createdAt: shareLink.createdAt,
      lastAccessedAt: shareLink.lastAccessedAt || undefined,
    };
  }

  /**
   * Get all share links for a project (owner only)
   */
  async getProjectShareLinks(
    projectId: string,
    userId: string
  ): Promise<ShareLinkData[]> {
    // Verify user owns the project
    const [project] = await db
      .select()
      .from(projects)
      .where(and(
        eq(projects.id, projectId),
        eq(projects.userId, userId)
      ))
      .limit(1);

    if (!project) {
      throw new Error("Project not found or access denied");
    }

    const links = await db
      .select()
      .from(shareLinks)
      .where(eq(shareLinks.projectId, projectId));

    return links.map(link => ({
      id: link.id,
      shareToken: link.shareToken,
      access: link.access,
      expiresAt: link.expiresAt || undefined,
      isActive: link.isActive,
      hasPassword: !!link.password,
      allowedEmails: link.allowedEmails as string[],
      clickCount: link.clickCount,
      createdAt: link.createdAt,
      lastAccessedAt: link.lastAccessedAt || undefined,
    }));
  }

  /**
   * Update share link settings
   */
  async updateShareLink(
    linkId: string,
    userId: string,
    updates: Partial<{
      access: "view" | "comment" | "edit";
      password: string | null;
      expiresAt: Date | null;
      allowedEmails: string[];
      isActive: boolean;
    }>
  ): Promise<ShareLinkData> {
    // Verify user owns the share link
    const [existingLink] = await db
      .select({
        shareLinks,
        project: projects,
      })
      .from(shareLinks)
      .innerJoin(projects, eq(shareLinks.projectId, projects.id))
      .where(and(
        eq(shareLinks.id, linkId),
        eq(projects.userId, userId)
      ))
      .limit(1);

    if (!existingLink) {
      throw new Error("Share link not found or access denied");
    }

    // Prepare updates
    const updateData: any = { ...updates, updatedAt: new Date() };
    
    // Hash password if being updated
    if (updates.password !== undefined) {
      updateData.password = updates.password ? await bcrypt.hash(updates.password, 10) : null;
    }

    // Update share link
    const [updatedLink] = await db
      .update(shareLinks)
      .set(updateData)
      .where(eq(shareLinks.id, linkId))
      .returning();

    return {
      id: updatedLink.id,
      shareToken: updatedLink.shareToken,
      access: updatedLink.access,
      expiresAt: updatedLink.expiresAt || undefined,
      isActive: updatedLink.isActive,
      hasPassword: !!updatedLink.password,
      allowedEmails: updatedLink.allowedEmails as string[],
      clickCount: updatedLink.clickCount,
      createdAt: updatedLink.createdAt,
      lastAccessedAt: updatedLink.lastAccessedAt || undefined,
    };
  }

  /**
   * Delete share link
   */
  async deleteShareLink(linkId: string, userId: string): Promise<void> {
    // Verify user owns the share link
    const [existingLink] = await db
      .select({
        shareLinks,
        project: projects,
      })
      .from(shareLinks)
      .innerJoin(projects, eq(shareLinks.projectId, projects.id))
      .where(and(
        eq(shareLinks.id, linkId),
        eq(projects.userId, userId)
      ))
      .limit(1);

    if (!existingLink) {
      throw new Error("Share link not found or access denied");
    }

    // Delete share link and related access records
    await db.delete(shareAccess).where(eq(shareAccess.shareLinkId, linkId));
    await db.delete(shareLinks).where(eq(shareLinks.id, linkId));
  }

  /**
   * Access shared project via share token
   */
  async accessSharedProject(
    request: ShareLinkAccessRequest
  ): Promise<ShareAccessInfo> {
    // Find share link
    const [shareLink] = await db
      .select({
        shareLinks,
        project: projects,
      })
      .from(shareLinks)
      .innerJoin(projects, eq(shareLinks.projectId, projects.id))
      .where(eq(shareLinks.shareToken, request.shareToken))
      .limit(1);

    if (!shareLink) {
      throw new Error("Share link not found");
    }

    const link = shareLink.shareLinks;
    const project = shareLink.project;
    // Owner identity is sourced from Neon Auth (users_sync), referenced by
    // projects.userId — there is no local users table to join against.
    const owner = await getUserIdentity(project.userId);

    // Check if link is active
    if (!link.isActive) {
      throw new Error("Share link has been disabled");
    }

    // Check if link has expired
    if (link.expiresAt && link.expiresAt < new Date()) {
      throw new Error("Share link has expired");
    }

    // Check password if required
    if (link.password && !request.password) {
      throw new Error("Password required");
    }

    if (link.password && request.password) {
      const isValidPassword = await bcrypt.compare(request.password, link.password);
      if (!isValidPassword) {
        throw new Error("Invalid password");
      }
    }

    // Check email restrictions
    const allowedEmails = link.allowedEmails as string[];
    if (allowedEmails.length > 0 && request.email) {
      if (!allowedEmails.includes(request.email)) {
        throw new Error("Email not authorized to access this project");
      }
    }

    // Record access
    await this.recordShareAccess(link.id, {
      email: request.email,
      ipAddress: request.ipAddress,
      userAgent: request.userAgent,
    });

    // Update click count and last accessed
    await db
      .update(shareLinks)
      .set({
        clickCount: link.clickCount + 1,
        lastAccessedAt: new Date(),
      })
      .where(eq(shareLinks.id, link.id));

    return {
      projectId: project.id,
      projectTitle: project.title,
      projectDescription: project.description,
      access: link.access,
      owner: {
        name: owner?.name ?? null,
        email: owner?.email ?? null,
      },
      isOwner: false,
      canEdit: link.access === "edit",
      canComment: link.access === "comment" || link.access === "edit",
    };
  }

  /**
   * Record share access for analytics
   */
  private async recordShareAccess(
    shareLinkId: string,
    accessInfo: {
      email?: string;
      ipAddress?: string;
      userAgent?: string;
    }
  ): Promise<void> {
    await db
      .insert(shareAccess)
      .values({
        shareLinkId,
        email: accessInfo.email || null,
        ipAddress: accessInfo.ipAddress || null,
        userAgent: accessInfo.userAgent || null,
      });
  }

  /**
   * Get share link analytics (owner only)
   */
  async getShareLinkAnalytics(
    linkId: string,
    userId: string
  ): Promise<{
    totalAccess: number;
    uniqueEmails: number;
    uniqueIPs: number;
    recentAccess: Array<{
      email?: string;
      ipAddress?: string;
      accessedAt: Date;
    }>;
  }> {
    // Verify user owns the share link
    const [existingLink] = await db
      .select({
        shareLinks,
        project: projects,
      })
      .from(shareLinks)
      .innerJoin(projects, eq(shareLinks.projectId, projects.id))
      .where(and(
        eq(shareLinks.id, linkId),
        eq(projects.userId, userId)
      ))
      .limit(1);

    if (!existingLink) {
      throw new Error("Share link not found or access denied");
    }

    // Get access records
    const accessRecords = await db
      .select()
      .from(shareAccess)
      .where(eq(shareAccess.shareLinkId, linkId));

    // Calculate analytics
    const totalAccess = accessRecords.length;
    const uniqueEmails = new Set(
      accessRecords.filter(a => a.email).map(a => a.email)
    ).size;
    const uniqueIPs = new Set(
      accessRecords.filter(a => a.ipAddress).map(a => a.ipAddress)
    ).size;

    // Get recent access (last 50)
    const recentAccess = accessRecords
      .sort((a, b) => b.accessedAt.getTime() - a.accessedAt.getTime())
      .slice(0, 50)
      .map(record => ({
        email: record.email || undefined,
        ipAddress: record.ipAddress || undefined,
        accessedAt: record.accessedAt,
      }));

    return {
      totalAccess,
      uniqueEmails,
      uniqueIPs,
      recentAccess,
    };
  }

  /**
   * Get public project info for shared access (no authentication required)
   */
  async getSharedProjectInfo(shareToken: string): Promise<{
    projectTitle: string;
    projectDescription: string;
    ownerName: string;
    requiresPassword: boolean;
    hasEmailRestrictions: boolean;
    isExpired: boolean;
    isActive: boolean;
  }> {
    const [shareLink] = await db
      .select({
        shareLinks,
        project: projects,
      })
      .from(shareLinks)
      .innerJoin(projects, eq(shareLinks.projectId, projects.id))
      .where(eq(shareLinks.shareToken, shareToken))
      .limit(1);

    if (!shareLink) {
      throw new Error("Share link not found");
    }

    const link = shareLink.shareLinks;
    const project = shareLink.project;
    const owner = await getUserIdentity(project.userId);

    return {
      projectTitle: project.title,
      projectDescription: project.description,
      ownerName: owner?.name ?? "",
      requiresPassword: !!link.password,
      hasEmailRestrictions: (link.allowedEmails as string[]).length > 0,
      isExpired: link.expiresAt ? link.expiresAt < new Date() : false,
      isActive: link.isActive,
    };
  }
}