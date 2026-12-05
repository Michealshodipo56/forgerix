import { describe, it, expect, vi, beforeEach } from 'vitest';

import { BillingService } from '../services/billing/billing-service';

// Mock Stripe
const mockStripe = {
  customers: {
    create: vi.fn(),
  },
  checkout: {
    sessions: {
      create: vi.fn(),
    },
  },
  subscriptions: {
    retrieve: vi.fn(),
    update: vi.fn(),
    cancel: vi.fn(),
  },
  billingPortal: {
    sessions: {
      create: vi.fn(),
    },
  },
  webhooks: {
    constructEvent: vi.fn(),
  },
  paymentMethods: {
    retrieve: vi.fn(),
    detach: vi.fn(),
  },
};

vi.mock('stripe', () => {
  return {
    default: vi.fn(() => mockStripe),
  };
});

describe('BillingService', () => {
  let billingService: BillingService;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.STRIPE_SECRET_KEY = 'sk_test_123';
    billingService = new BillingService();
  });

  it('should initialize with Stripe key', () => {
    expect(billingService).toBeInstanceOf(BillingService);
  });

  it('should throw error without Stripe key', () => {
    delete process.env.STRIPE_SECRET_KEY;
    const service = new BillingService();
    expect(() => (service as any).stripe).toThrow('STRIPE_SECRET_KEY environment variable is required');
  });

  describe('getSubscriptionPlans', () => {
    it('should return active subscription plans', async () => {
      const mockPlans = [
        {
          id: 'free',
          name: 'Free Plan',
          priceMonthly: 0,
          priceYearly: 0,
          isActive: true,
          sortOrder: 1,
          createdAt: new Date(),
          updatedAt: new Date(),
          features: {},
          limits: {},
        },
      ];

      const mockDb = await import('../db');
      vi.mocked(mockDb.db.select).mockReturnValue({
        from: vi.fn().mockReturnValue({
          where: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockResolvedValue(mockPlans),
          }),
        }),
      } as any);

      const plans = await billingService.getSubscriptionPlans();
      expect(plans).toHaveLength(1);
      expect(plans[0].id).toBe('free');
    });
  });

  describe('calculateTokenCost', () => {
    it('should calculate cost for OpenAI GPT-4', () => {
      const cost = (billingService as any).calculateTokenCost('openai', 'gpt-4', 1000);
      expect(cost).toBe(6); // 6 cents per 1k tokens
    });

    it('should use default cost for unknown provider', () => {
      const cost = (billingService as any).calculateTokenCost('unknown-provider', 'model', 1000);
      expect(cost).toBe(2); // Fallback cost
    });

    it('should handle fractional tokens', () => {
      const cost = (billingService as any).calculateTokenCost('openai', 'gpt-3.5-turbo', 500);
      expect(cost).toBe(0); // Should round to 0 for small amounts
    });
  });

  describe('checkPlanLimits', () => {
    it('should allow generation within limits', async () => {
      const mockUsage = {
        generationsCount: 2,
        tokensUsed: BigInt(10000),
        projectsCount: 1,
      };

      vi.spyOn(billingService, 'getUserSubscription').mockResolvedValue({
        plan: {
          limits: {
            monthly_generations: 5,
            monthly_tokens: 50000,
            max_projects: 10,
          },
        },
      } as any);

      vi.spyOn(billingService, 'getUserUsage').mockResolvedValue(mockUsage as any);

      const result = await billingService.checkPlanLimits('user-123', 'generation');
      expect(result.allowed).toBe(true);
    });

    it('should allow generation even after the former monthly limit', async () => {
      const mockUsage = {
        generationsCount: 5,
        tokensUsed: BigInt(10000),
        projectsCount: 1,
      };

      vi.spyOn(billingService, 'getUserSubscription').mockResolvedValue({
        plan: {
          limits: {
            monthly_generations: 5,
            monthly_tokens: 50000,
            max_projects: 10,
          },
        },
      } as any);

      vi.spyOn(billingService, 'getUserUsage').mockResolvedValue(mockUsage as any);

      const result = await billingService.checkPlanLimits('user-123', 'generation');
      expect(result.allowed).toBe(true);
      expect(result.reason).toBeUndefined();
    });
  });
});