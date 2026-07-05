export interface SubscriptionPlan {
  id: string;
  name: string;
  description?: string;
  priceMonthly: number; // in cents
  priceYearly: number; // in cents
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
  generations: number | string; // number or "unlimited"
  projects: number | string;
  agents: string[] | string; // array of agent types or "all"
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
  plan?: SubscriptionPlan; // Populated when joined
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
  billingPeriod: string; // YYYY-MM
  tokensUsed: bigint;
  generationsCount: number;
  projectsCount: number;
  apiCallsCount: number;
  totalCost: number; // in cents
  createdAt: string;
  updatedAt: string;
}

export interface Invoice {
  id: string;
  userId: string;
  stripeInvoiceId?: string;
  subscriptionId?: string;
  amountDue: number; // in cents
  amountPaid: number;
  currency: string;
  status: "draft" | "open" | "paid" | "void" | "uncollectible";
  billingPeriodStart?: string;
  billingPeriodEnd?: string;
  dueDate?: string;
  paidAt?: string;
  invoicePdf?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentTransaction {
  id: string;
  userId: string;
  invoiceId?: string;
  stripePaymentIntentId?: string;
  stripeChargeId?: string;
  amount: number; // in cents
  currency: string;
  status: "succeeded" | "pending" | "failed" | "canceled" | "requires_action";
  paymentMethodId?: string;
  failureReason?: string;
  createdAt: string;
  updatedAt: string;
}

// Request/Response types for API

export interface CreateSubscriptionRequest {
  planId: string;
  billingCycle: "monthly" | "yearly";
  paymentMethodId?: string;
  trial?: boolean;
}

export interface UpdateSubscriptionRequest {
  planId?: string;
  billingCycle?: "monthly" | "yearly";
  cancelAtPeriodEnd?: boolean;
}

export interface AddPaymentMethodRequest {
  stripePaymentMethodId: string;
  setAsDefault?: boolean;
}

export interface BillingPortalRequest {
  returnUrl?: string;
}

export interface UsageOverview {
  currentUsage: UserUsage;
  planLimits: PlanLimits;
  percentages: {
    tokens: number;
    generations: number;
    projects: number;
  };
  daysUntilReset: number;
}

export interface SubscriptionPreview {
  plan: SubscriptionPlan;
  prorationAmount?: number;
  nextInvoiceAmount: number;
  nextInvoiceDate: string;
  immediateCharge?: number;
}

export interface BillingHistory {
  invoices: Invoice[];
  transactions: PaymentTransaction[];
  totalPages: number;
  currentPage: number;
}

export interface WebhookEvent {
  id: string;
  type: string;
  data: any;
  created: number;
}

// Stripe webhook event types we handle
export type StripeWebhookEventType = 
  | "customer.subscription.created"
  | "customer.subscription.updated" 
  | "customer.subscription.deleted"
  | "invoice.payment_succeeded"
  | "invoice.payment_failed"
  | "payment_method.attached"
  | "payment_method.detached";