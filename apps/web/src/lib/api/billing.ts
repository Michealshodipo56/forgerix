export interface SubscriptionPlan {
  id: string;
  name: string;
  description?: string;
  priceMonthly: number;
  priceYearly: number;
  stripePriceMonthly?: string;
  stripePriceYearly?: string;
  features: PlanFeatures;
  limits: PlanLimits;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
}

export interface PlanFeatures {
  generations: number | string;
  projects: number | string;
  agents: string[] | string;
  export_formats: string[];
  support: "community" | "email" | "priority" | "dedicated";
  api_access?: boolean;
  sso?: boolean;
  custom_agents?: boolean;
}

export interface PlanLimits {
  monthly_tokens: number;
  monthly_generations: number;
  max_projects: number;
  max_team_members: number;
}

export interface UserSubscription {
  id: string;
  userId: string;
  planId: string;
  stripeSubscriptionId?: string;
  stripeCustomerId?: string;
  status: "active" | "canceled" | "past_due" | "unpaid" | "trialing" | "incomplete";
  billingCycle: "monthly" | "yearly";
  currentPeriodStart?: string;
  currentPeriodEnd?: string;
  cancelAtPeriodEnd: boolean;
  canceledAt?: string;
  trialStart?: string;
  trialEnd?: string;
  createdAt: string;
  updatedAt: string;
  plan?: SubscriptionPlan;
}

export interface PaymentMethod {
  id: string;
  userId: string;
  stripePaymentMethodId: string;
  type: string;
  brand?: string;
  last4?: string;
  expMonth?: number;
  expYear?: number;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UserUsage {
  id: string;
  userId: string;
  billingPeriod: string;
  tokensUsed: bigint;
  generationsCount: number;
  projectsCount: number;
  apiCallsCount: number;
  totalCost: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateSubscriptionRequest {
  planId: string;
  billingCycle: "monthly" | "yearly";
  paymentMethodId?: string;
}

export interface AddPaymentMethodRequest {
  stripePaymentMethodId: string;
}

import { cached, cache } from "../cache";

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

// Cached API calls for read-only operations
const cachedApiCall = cached(apiCall, 5 * 60 * 1000); // 5 minutes

export const billingApi = {
  /**
   * Get subscription plans (cached)
   */
  async getPlans(): Promise<{ success: boolean; data: SubscriptionPlan[] }> {
    return cachedApiCall("/billing/plans");
  },

  /**
   * Get current subscription (cached)
   */
  async getSubscription(): Promise<{ success: boolean; data: UserSubscription | null }> {
    return cachedApiCall("/billing/subscription");
  },

  /**
   * Create subscription (invalidate cache)
   */
  async createSubscription(data: CreateSubscriptionRequest): Promise<{
    success: boolean;
    data: { url: string };
    message: string;
  }> {
    const result = await apiCall("/billing/subscription", {
      method: "POST",
      body: JSON.stringify(data),
    });
    
    // Invalidate related cache entries
    cache.delete('"/billing/subscription"');
    cache.delete('"/billing/plans"');
    
    return result;
  },

  /**
   * Cancel subscription
   */
  async cancelSubscription(cancelAtPeriodEnd = true): Promise<{
    success: boolean;
    message: string;
  }> {
    return apiCall(`/billing/subscription?cancelAtPeriodEnd=${cancelAtPeriodEnd}`, {
      method: "DELETE",
    });
  },

  /**
   * Get payment methods
   */
  async getPaymentMethods(): Promise<{ success: boolean; data: PaymentMethod[] }> {
    return apiCall("/billing/payment-methods");
  },

  /**
   * Add payment method
   */
  async addPaymentMethod(data: AddPaymentMethodRequest): Promise<{
    success: boolean;
    data: PaymentMethod;
    message: string;
  }> {
    return apiCall("/billing/payment-methods", {
      method: "POST",
      body: JSON.stringify(data),
    });
  },

  /**
   * Remove payment method
   */
  async removePaymentMethod(paymentMethodId: string): Promise<{
    success: boolean;
    message: string;
  }> {
    return apiCall(`/billing/payment-methods/${paymentMethodId}`, {
      method: "DELETE",
    });
  },

  /**
   * Get usage information
   */
  async getUsage(billingPeriod?: string): Promise<{
    success: boolean;
    data: {
      usage: UserUsage | null;
      limits: PlanLimits | null;
    };
  }> {
    const query = billingPeriod ? `?billingPeriod=${billingPeriod}` : "";
    return apiCall(`/billing/usage${query}`);
  },

  /**
   * Create customer portal session
   */
  async createPortalSession(): Promise<{
    success: boolean;
    data: { url: string };
    message: string;
  }> {
    return apiCall("/billing/portal", {
      method: "POST",
    });
  },
};

/**
 * Format price from cents to dollars
 */
export function formatPrice(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

/**
 * Format usage numbers
 */
export function formatUsage(value: number | bigint | string): string {
  const num = typeof value === "bigint" ? Number(value) : Number(value);
  
  if (num >= 1_000_000) {
    return `${(num / 1_000_000).toFixed(1)}M`;
  }
  if (num >= 1_000) {
    return `${(num / 1_000).toFixed(1)}K`;
  }
  return num.toLocaleString();
}

/**
 * Calculate savings for yearly billing
 */
export function calculateYearlySavings(monthlyPrice: number, yearlyPrice: number): {
  savingsAmount: number;
  savingsPercentage: number;
} {
  const monthlyTotal = monthlyPrice * 12;
  const savingsAmount = monthlyTotal - yearlyPrice;
  const savingsPercentage = Math.round((savingsAmount / monthlyTotal) * 100);
  
  return { savingsAmount, savingsPercentage };
}