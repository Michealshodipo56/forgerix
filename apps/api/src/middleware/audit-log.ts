import type { FastifyRequest, FastifyReply } from "fastify";

import { db } from "../db";
import { auditLogs } from "../db/schema";

export interface AuditLogEntry {
  userId?: string;
  action: string;
  resource: string;
  resourceId?: string;
  ipAddress: string;
  userAgent?: string;
  metadata?: Record<string, any>;
  status: 'success' | 'failure' | 'error';
  errorMessage?: string;
}

export class AuditLogger {
  async log(entry: AuditLogEntry): Promise<void> {
    try {
      await db.insert(auditLogs).values({
        userId: entry.userId || null,
        action: entry.action,
        resource: entry.resource,
        resourceId: entry.resourceId || null,
        ipAddress: entry.ipAddress,
        userAgent: entry.userAgent || null,
        metadata: entry.metadata || {},
        status: entry.status,
        errorMessage: entry.errorMessage || null,
      });
    } catch (error) {
      console.error('Failed to write audit log:', error);
    }
  }

  middleware() {
    return async (request: FastifyRequest, reply: FastifyReply) => {
      const startTime = Date.now();
      
      // Log after response
      reply.raw.on("finish", async () => {
        const endTime = Date.now();
        const duration = endTime - startTime;
        
        // Skip logging for health checks and static assets
        if (request.url.includes('/health') || request.url.includes('/static/')) {
          return;
        }

        const user = request.user as any;
        const status = reply.statusCode >= 400 ? 'failure' : 'success';
        
        await this.log({
          userId: user?.sub,
          action: request.method,
          // Never persist query strings: the SSE endpoint carries a short-lived
          // bearer token in `?token=...`, and the audit column is intentionally
          // sized for route paths rather than arbitrary query data.
          resource: request.url.split("?", 1)[0],
          resourceId: request.params ? JSON.stringify(request.params) : undefined,
          ipAddress: request.ip,
          userAgent: request.headers['user-agent'],
          metadata: {
            statusCode: reply.statusCode,
            duration,
            contentLength: reply.getHeader('content-length'),
          },
          status,
          errorMessage: status === 'failure' ? `HTTP ${reply.statusCode}` : undefined,
        });
      });
    };
  }

  // Helper methods for specific actions
  async logAuth(userId: string, action: string, ipAddress: string, success: boolean, details?: Record<string, any>): Promise<void> {
    await this.log({
      userId,
      action,
      resource: 'auth',
      ipAddress,
      metadata: details,
      status: success ? 'success' : 'failure',
    });
  }

  async logDataAccess(userId: string, resource: string, resourceId: string, ipAddress: string): Promise<void> {
    await this.log({
      userId,
      action: 'READ',
      resource,
      resourceId,
      ipAddress,
      status: 'success',
    });
  }

  async logDataModification(userId: string, action: string, resource: string, resourceId: string, ipAddress: string, changes?: Record<string, any>): Promise<void> {
    await this.log({
      userId,
      action,
      resource,
      resourceId,
      ipAddress,
      metadata: { changes },
      status: 'success',
    });
  }

  async logSecurityEvent(action: string, ipAddress: string, details: Record<string, any>): Promise<void> {
    await this.log({
      action,
      resource: 'security',
      ipAddress,
      metadata: details,
      status: 'failure',
    });
  }
}

export const auditLogger = new AuditLogger();
