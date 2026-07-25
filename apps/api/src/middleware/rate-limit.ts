import type { FastifyRequest, FastifyReply } from "fastify";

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
}

export class RateLimiter {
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
      // Clean old entries and count current requests
      await redis.zremrangebyscore(key, 0, windowStart);
      const count = await redis.zcard(key);
      
      // Check if limit exceeded
      if (count >= this.options.maxRequests) {
        // Get reset time (oldest entry + window)
        const oldest = await redis.zrange(key, 0, 0, 'WITHSCORES');
        const resetTime = oldest.length > 0 ? parseInt(oldest[1]) + this.options.windowMs : now + this.options.windowMs;
        
        return {
          count,
          resetTime,
        };
      }

      // Add current request
      await redis.zadd(key, now, `${now}-${Math.random()}`);
      await redis.expire(key, Math.ceil(this.options.windowMs / 1000));

      return {
        count: count + 1,
        resetTime: now + this.options.windowMs,
      };
    } catch (error) {
      console.error('Rate limiting error:', error);
      // On Redis error, allow request but log
      return {
        count: 0,
        resetTime: now + this.options.windowMs,
      };
    }
  }

  handler() {
    return async (request: FastifyRequest, reply: FastifyReply) => {
      const { count, resetTime } = await this.check(request);
      
      // Set rate limit headers
      reply.header('X-RateLimit-Limit', this.options.maxRequests);
      reply.header('X-RateLimit-Remaining', Math.max(0, this.options.maxRequests - count));
      reply.header('X-RateLimit-Reset', new Date(resetTime).toISOString());
      
      if (count > this.options.maxRequests) {
        const retryAfter = Math.ceil((resetTime - Date.now()) / 1000);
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