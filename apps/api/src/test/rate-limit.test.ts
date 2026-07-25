import { describe, it, expect, vi, beforeEach } from 'vitest';

import { RateLimiter } from '../middleware/rate-limit';

describe('RateLimiter', () => {
  let rateLimiter: RateLimiter;
  let mockRequest: any;

  beforeEach(() => {
    rateLimiter = new RateLimiter({
      windowMs: 60000, // 1 minute
      maxRequests: 5,
    });

    mockRequest = {
      ip: '127.0.0.1',
      user: { sub: 'user-123' },
    };
  });

  it('should allow requests within limit', async () => {
    const result = await rateLimiter.check(mockRequest);
    
    expect(result.count).toBe(1);
    expect(result.resetTime).toBeGreaterThan(Date.now());
  });

  it('should use custom key generator', () => {
    const customLimiter = new RateLimiter({
      windowMs: 60000,
      maxRequests: 5,
      keyGenerator: (req) => `custom:${req.ip}`,
    });

    const key = (customLimiter as any).getKey(mockRequest);
    expect(key).toBe('custom:127.0.0.1');
  });

  it('should handle missing user gracefully', () => {
    const requestWithoutUser = { ip: '127.0.0.1' };
    const key = (rateLimiter as any).getKey(requestWithoutUser);
    expect(key).toBe('rate_limit:127.0.0.1');
  });

  it('should create rate limit handler', () => {
    const handler = rateLimiter.handler();
    expect(typeof handler).toBe('function');
  });
});