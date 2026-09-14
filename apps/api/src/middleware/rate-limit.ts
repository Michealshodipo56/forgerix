import type { FastifyRequest, FastifyReply } from "fastify";
import { randomUUID } from "node:crypto";

import { redis } from "../redis";

interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
  keyGenerator?: (request: FastifyRequest) => string;
  skipSuccessfulRequests?: boolean;
  skipFailedRequests?: boolean;
}

interface RateLimitInfo {
  count: number;
  resetTime: number;
  allowed: boolean;
}

export class RateLimiter {
  private readonly fallback = new Map<string, { count: number; resetTime: number }>();
  constructor(private options: RateLimitOptions) {}

  private getKey(request: FastifyRequest): string {
    if (this.options.keyGenerator) {
      return this.options.keyGenerator(request);
    }
    
    // Default key based on IP and user
    const ip = request.ip;
    const user = (request.user as any)?.sub;
    return `rate_limit:${user || ip}`;
  }

  async check(request: FastifyRequest): Promise<RateLimitInfo> {
    const key = this.getKey(request);
    const now = Date.now();
    const windowStart = now - this.options.windowMs;

    try {
      const result = await redis.eval(`
        redis.call('ZREMRANGEBYSCORE', KEYS[1], 0, ARGV[1])
        local count = redis.call('ZCARD', KEYS[1])
        if count >= tonumber(ARGV[3]) then
          local oldest = redis.call('ZRANGE', KEYS[1], 0, 0, 'WITHSCORES')
          return {0, count, tonumber(oldest[2]) + tonumber(ARGV[4])}
        end
        redis.call('ZADD', KEYS[1], ARGV[2], ARGV[5])
        redis.call('PEXPIRE', KEYS[1], ARGV[4])
        return {1, count + 1, tonumber(ARGV[2]) + tonumber(ARGV[4])}
      `, 1, key, windowStart, now, this.options.maxRequests, this.options.windowMs, randomUUID()) as number[];
      return { allowed: result[0] === 1, count: result[1], resetTime: result[2] };
    } catch {
      for (const [entryKey, entry] of this.fallback) {
        if (entry.resetTime <= now) this.fallback.delete(entryKey);
      }
      let entry = this.fallback.get(key);
      if (!entry) {
        if (this.fallback.size >= 10000) {
          return { allowed: false, count: this.options.maxRequests, resetTime: now + this.options.windowMs };
        }
        entry = { count: 0, resetTime: now + this.options.windowMs };
        this.fallback.set(key, entry);
      }
      const allowed = entry.count < this.options.maxRequests;
      if (allowed) entry.count += 1;
      return { ...entry, allowed };
    }
  }

  handler() {
    return async (request: FastifyRequest, reply: FastifyReply) => {
      const { count, resetTime, allowed } = await this.check(request);
      
      // Set rate limit headers
      reply.header('X-RateLimit-Limit', this.options.maxRequests);
      reply.header('X-RateLimit-Remaining', Math.max(0, this.options.maxRequests - count));
      reply.header('X-RateLimit-Reset', new Date(resetTime).toISOString());
      
      if (!allowed) {
        const retryAfter = Math.max(1, Math.ceil((resetTime - Date.now()) / 1000));
        reply.header('Retry-After', retryAfter);
        
        return reply.status(429).send({
          error: 'Too Many Requests',
          message: 'Rate limit exceeded, please try again later.',
          retryAfter,
        });
      }
    };
  }
}

// Rate limiters for different endpoints
export const globalRateLimit = new RateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 1000, // per window per user/IP
});

export const authRateLimit = new RateLimiter({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 5, // per window per IP
  keyGenerator: (req) => `auth_rate_limit:${req.ip}`,
});

export const generationRateLimit = new RateLimiter({
  windowMs: 60 * 60 * 1000, // 1 hour
  maxRequests: 50, // per hour per user
  keyGenerator: (req) => `generation_rate_limit:${(req.user as any)?.sub}`,
});

export const apiRateLimit = new RateLimiter({
  windowMs: 60 * 1000, // 1 minute
  maxRequests: 100, // per minute per user
  keyGenerator: (req) => `api_rate_limit:${(req.user as any)?.sub || req.ip}`,
});
