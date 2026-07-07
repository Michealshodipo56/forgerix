import { eq, and, desc } from "drizzle-orm";

type Stripe = any;

import { db } from "../../db";
import {
  subscriptionPlans,
  userSubscriptions,
  userPaymentMethods,
  userUsage,
  users
} from "../../db/schema";
import type {
  SubscriptionPlan,
  UserSubscription,
  PaymentMethod,
  UserUsage
} from "./types";

export class BillingService {
  private _stripe: Stripe | null = null;

  constructor() {
    // Stripe is lazily initialized to avoid crashing the server at startup
    // when STRIPE_SECRET_KEY is not configured (e.g. in dev/demo mode).
  }

  private get stripe(): Stripe {
    if (!this._stripe) {
      const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
      if (!stripeSecretKey) {
        throw new Error("STRIPE_SECRET_KEY environment variable is required for billing features");
      }
      let StripeCtor: any;
      try {
        // Load Stripe only when billing features are actually used.
        // This keeps the API bootable in environments where the package is not installed yet.
        const stripeModule = require("stripe");
        StripeCtor = stripeModule.default ?? stripeModule;
      } catch (error) {
        throw new Error(
          "The stripe package is not installed. Install dependencies to use billing features."
        );
      }

      this._stripe = new StripeCtor(stripeSecretKey, {
        apiVersion: "2024-06-20",
      });
    }
    return this._stripe;
  }

  /**
   * Get all active subscription plans
   */
  async getSubscriptionPlans(): Promise<SubscriptionPlan[]> {
    const plans = await db
      .select()
      .from(subscriptionPlans)
      .where(eq(subscriptionPlans.isActive, true))
      .orderBy(subscriptionPlans.sortOrder);

    return plans.map(plan => ({
      id: plan.id,
      name: plan.name,
      description: plan.description || undefined,
      priceMonthly: plan.priceMonthly,
      priceYearly: plan.priceYearly,
      stripePriceMonthly: plan.stripePriceMonthly || undefined,
      stripePriceYearly: plan.stripePriceYearly || undefined,
      features: plan.features as any,
      limits: plan.limits as any,
      isActive: plan.isActive,
      sortOrder: plan.sortOrder,
      createdAt: plan.createdAt.toISOString(),
      updatedAt: plan.updatedAt.toISOString(),
    }));
  }

  /**
   * Get user's current subscription
   */
  async getUserSubscription(userId: string): Promise<UserSubscription | null> {
    const subscription = await db
      .select({
        id: userSubscriptions.id,
        userId: userSubscriptions.userId,
        planId: userSubscriptions.planId,
        stripeSubscriptionId: userSubscriptions.stripeSubscriptionId,
        stripeCustomerId: userSubscriptions.stripeCustomerId,
        status: userSubscriptions.status,
        billingCycle: userSubscriptions.billingCycle,
        currentPeriodStart: userSubscriptions.currentPeriodStart,
        currentPeriodEnd: userSubscriptions.currentPeriodEnd,
        cancelAtPeriodEnd: userSubscriptions.cancelAtPeriodEnd,
        canceledAt: userSubscriptions.canceledAt,
        trialStart: userSubscriptions.trialStart,
        trialEnd: userSubscriptions.trialEnd,
        createdAt: userSubscriptions.createdAt,
        updatedAt: userSubscriptions.updatedAt,
        plan: subscriptionPlans,
      })
      .from(userSubscriptions)
      .leftJoin(subscriptionPlans, eq(userSubscriptions.planId, subscriptionPlans.id))
      .where(eq(userSubscriptions.userId, userId))
      .orderBy(desc(userSubscriptions.createdAt))
      .limit(1);

    if (!subscription.length) {
      return null;
    }

    const sub = subscription[0];
    return {
      id: sub.id,
      userId: sub.userId,
      planId: sub.planId,
      stripeSubscriptionId: sub.stripeSubscriptionId || undefined,
      stripeCustomerId: sub.stripeCustomerId || undefined,
      status: sub.status as any,
      billingCycle: sub.billingCycle as any,
      currentPeriodStart: sub.currentPeriodStart?.toISOString(),
      currentPeriodEnd: sub.currentPeriodEnd?.toISOString(),
      cancelAtPeriodEnd: sub.cancelAtPeriodEnd,
      canceledAt: sub.canceledAt?.toISOString(),
      trialStart: sub.trialStart?.toISOString(),
      trialEnd: sub.trialEnd?.toISOString(),
      createdAt: sub.createdAt.toISOString(),
      updatedAt: sub.updatedAt.toISOString(),
      plan: sub.plan ? {
        id: sub.plan.id,
        name: sub.plan.name,
        description: sub.plan.description || undefined,
        priceMonthly: sub.plan.priceMonthly,
        priceYearly: sub.plan.priceYearly,
        stripePriceMonthly: sub.plan.stripePriceMonthly || undefined,
        stripePriceYearly: sub.plan.stripePriceYearly || undefined,
        features: sub.plan.features as any,
        limits: sub.plan.limits as any,
        isActive: sub.plan.isActive,
        sortOrder: sub.plan.sortOrder,
        createdAt: sub.plan.createdAt.toISOString(),
        updatedAt: sub.plan.updatedAt.toISOString(),
      } : undefined,
    };
  }

  /**
   * Create or update subscription
   */
  async createSubscription(
    userId: string,
    planId: string,
    billingCycle: "monthly" | "yearly",
    _paymentMethodId?: string
  ): Promise<{ url: string }> {
    // Get the subscription plan
    const [plan] = await db
      .select()
      .from(subscriptionPlans)
      .where(eq(subscriptionPlans.id, planId))
      .limit(1);

    if (!plan) {
      throw new Error("Plan not found");
    }

    // Get or create Stripe customer
    const [user] = await db
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!user) {
      throw new Error("User not found");
    }

    let customerId = null;

    // Check existing subscription
    const existingSub = await this.getUserSubscription(userId);
    if (existingSub?.stripeCustomerId) {
      customerId = existingSub.stripeCustomerId;
    } else {
      // Create Stripe customer
      const customer = await this.stripe.customers.create({
        email: user.email,
        name: user.name,
        metadata: {
          userId,
        },
      });
      customerId = customer.id;
    }

    // Get the appropriate Stripe price ID
    const stripePriceId = billingCycle === "monthly" 
      ? plan.stripePriceMonthly 
      : plan.stripePriceYearly;

    if (!stripePriceId) {
      throw new Error(`No Stripe price configured for ${billingCycle} billing`);
    }

    // Create checkout session
    const session = await this.stripe.checkout.sessions.create({
      customer: customerId,
      payment_method_types: ["card"],
      line_items: [
        {
          price: stripePriceId,
          quantity: 1,
        },
      ],
      mode: "subscription",
      success_url: `${process.env.WEB_URL}/dashboard/settings?tab=billing&success=true`,
      cancel_url: `${process.env.WEB_URL}/dashboard/settings?tab=billing&canceled=true`,
      metadata: {
        userId,
        planId,
        billingCycle,
      },
    });

    return { url: session.url! };
  }

  /**
   * Cancel subscription
   */
  async cancelSubscription(userId: string, cancelAtPeriodEnd = true): Promise<void> {
    const subscription = await this.getUserSubscription(userId);
    if (!subscription?.stripeSubscriptionId) {
      throw new Error("No active subscription found");
    }

    // Cancel in Stripe
    if (cancelAtPeriodEnd) {
      await this.stripe.subscriptions.update(subscription.stripeSubscriptionId, {
        cancel_at_period_end: true,
      });
    } else {
      await this.stripe.subscriptions.cancel(subscription.stripeSubscriptionId);
    }

    // Update local database
    await db
      .update(userSubscriptions)
      .set({
        cancelAtPeriodEnd,
        canceledAt: cancelAtPeriodEnd ? null : new Date(),
        status: cancelAtPeriodEnd ? subscription.status : "canceled",
        updatedAt: new Date(),
      })
      .where(eq(userSubscriptions.id, subscription.id));
  }

  /**
   * Get user's payment methods
   */
  async getUserPaymentMethods(userId: string): Promise<PaymentMethod[]> {
    const paymentMethods = await db
      .select()
      .from(userPaymentMethods)
      .where(eq(userPaymentMethods.userId, userId))
      .orderBy(desc(userPaymentMethods.isDefault), desc(userPaymentMethods.createdAt));

    return paymentMethods.map(pm => ({
      id: pm.id,
      userId: pm.userId,
      stripePaymentMethodId: pm.stripePaymentMethodId,
      type: pm.type,
      brand: pm.brand || undefined,
      last4: pm.last4 || undefined,
      expMonth: pm.expMonth || undefined,
      expYear: pm.expYear || undefined,
      isDefault: pm.isDefault,
      createdAt: pm.createdAt.toISOString(),
      updatedAt: pm.updatedAt.toISOString(),
    }));
  }

  /**
   * Add payment method
   */
  async addPaymentMethod(userId: string, stripePaymentMethodId: string): Promise<PaymentMethod> {
    // Get payment method from Stripe
    const stripePM = await this.stripe.paymentMethods.retrieve(stripePaymentMethodId);

    // Check if user has existing payment methods
    const existingMethods = await this.getUserPaymentMethods(userId);
    const isDefault = existingMethods.length === 0;

    // If setting as default, remove default from others
    if (isDefault) {
      await db
        .update(userPaymentMethods)
        .set({ isDefault: false })
        .where(eq(userPaymentMethods.userId, userId));
    }

    const [paymentMethod] = await db
      .insert(userPaymentMethods)
      .values({
        userId,
        stripePaymentMethodId,
        type: stripePM.type,
        brand: stripePM.card?.brand,
        last4: stripePM.card?.last4,
        expMonth: stripePM.card?.exp_month,
        expYear: stripePM.card?.exp_year,
        isDefault,
      })
      .returning();

    return {
      id: paymentMethod.id,
      userId: paymentMethod.userId,
      stripePaymentMethodId: paymentMethod.stripePaymentMethodId,
      type: paymentMethod.type,
      brand: paymentMethod.brand || undefined,
      last4: paymentMethod.last4 || undefined,
      expMonth: paymentMethod.expMonth || undefined,
      expYear: paymentMethod.expYear || undefined,
      isDefault: paymentMethod.isDefault,
      createdAt: paymentMethod.createdAt.toISOString(),
      updatedAt: paymentMethod.updatedAt.toISOString(),
    };
  }

  /**
   * Remove payment method
   */
  async removePaymentMethod(userId: string, paymentMethodId: string): Promise<void> {
    // Get the payment method
    const [paymentMethod] = await db
      .select()
      .from(userPaymentMethods)
      .where(and(
        eq(userPaymentMethods.userId, userId),
        eq(userPaymentMethods.id, paymentMethodId)
      ))
      .limit(1);

    if (!paymentMethod) {
      throw new Error("Payment method not found");
    }

    // Detach from Stripe
    await this.stripe.paymentMethods.detach(paymentMethod.stripePaymentMethodId);

    // Remove from database
    await db
      .delete(userPaymentMethods)
      .where(eq(userPaymentMethods.id, paymentMethodId));

    // If this was the default, set another as default
    if (paymentMethod.isDefault) {
      const [firstMethod] = await db
        .select()
        .from(userPaymentMethods)
        .where(eq(userPaymentMethods.userId, userId))
        .limit(1);

      if (firstMethod) {
        await db
          .update(userPaymentMethods)
          .set({ isDefault: true })
          .where(eq(userPaymentMethods.id, firstMethod.id));
      }
    }
  }

  /**
   * Get user usage for a specific billing period
   */
  async getUserUsage(userId: string, billingPeriod?: string): Promise<UserUsage | null> {
    const period = billingPeriod || new Date().toISOString().slice(0, 7); // YYYY-MM

    const [usage] = await db
      .select()
      .from(userUsage)
      .where(and(
        eq(userUsage.userId, userId),
        eq(userUsage.billingPeriod, period)
      ))
      .limit(1);

    if (!usage) {
      return null;
    }

    return {
      id: usage.id,
      userId: usage.userId,
      billingPeriod: usage.billingPeriod,
      tokensUsed: usage.tokensUsed,
      generationsCount: usage.generationsCount,
      projectsCount: usage.projectsCount,
      apiCallsCount: usage.apiCallsCount,
      totalCost: usage.totalCost,
      createdAt: usage.createdAt.toISOString(),
      updatedAt: usage.updatedAt.toISOString(),
    };
  }

  /**
   * Update user usage (called from AI services)
   */
  async updateUsage(
    userId: string,
    tokens: number,
    cost: number, // in cents
    billingPeriod?: string
  ): Promise<void> {
    const period = billingPeriod || new Date().toISOString().slice(0, 7);

    // Check if usage record exists
    const existingUsage = await db
      .select()
      .from(userUsage)
      .where(and(
        eq(userUsage.userId, userId),
        eq(userUsage.billingPeriod, period)
      ))
      .limit(1);

    if (existingUsage.length > 0) {
      // Update existing usage
      const current = existingUsage[0];
      await db
        .update(userUsage)
        .set({
          tokensUsed: BigInt(Number(current.tokensUsed) + tokens),
          generationsCount: current.generationsCount + 1,
          apiCallsCount: current.apiCallsCount + 1,
          totalCost: current.totalCost + cost,
          updatedAt: new Date(),
        })
        .where(and(
          eq(userUsage.userId, userId),
          eq(userUsage.billingPeriod, period)
        ));
    } else {
      // Create new usage record
      await db
        .insert(userUsage)
        .values({
          userId,
          billingPeriod: period,
          tokensUsed: BigInt(tokens),
          generationsCount: 1,
          apiCallsCount: 1,
          totalCost: cost,
        });
    }
  }

  /**
   * Check if user can perform an action based on their plan limits
   */
  async checkPlanLimits(userId: string, action: "generation" | "project"): Promise<{
    allowed: boolean;
    reason?: string;
  }> {
    const subscription = await this.getUserSubscription(userId);
    
    // If no subscription, assume free plan limits
    if (!subscription?.plan) {
      const usage = await this.getUserUsage(userId);
      const generationsUsed = usage?.generationsCount || 0;
      
      if (action === "generation" && generationsUsed >= 5) {
        return {
          allowed: false,
          reason: "Monthly generation limit reached. Upgrade your plan to continue.",
        };
      }
      
      return { allowed: true };
    }

    const limits = subscription.plan.limits;
    const usage = await this.getUserUsage(userId);

    if (action === "generation") {
      const generationsUsed = usage?.generationsCount || 0;
      if (limits.monthly_generations > 0 && generationsUsed >= limits.monthly_generations) {
        return {
          allowed: false,
          reason: "Monthly generation limit reached.",
        };
      }
    }

    if (action === "project") {
      // Check project count from projects table would go here
      // For now, just return allowed
    }

    return { allowed: true };
  }

  /**
   * Handle Stripe webhook
   */
  async handleWebhook(body: any, signature: string): Promise<void> {
    const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!webhookSecret) {
      throw new Error("STRIPE_WEBHOOK_SECRET not configured");
    }

    let event: any;
    
    try {
      event = this.stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch (err) {
      throw new Error(`Webhook signature verification failed: ${err}`);
    }

    switch (event.type) {
      case "checkout.session.completed":
        await this.handleCheckoutCompleted(event.data.object as any);
        break;

      case "customer.subscription.updated":
        await this.handleSubscriptionUpdated(event.data.object as any);
        break;

      case "customer.subscription.deleted":
        await this.handleSubscriptionDeleted(event.data.object as any);
        break;

      case "invoice.payment_succeeded":
        await this.handlePaymentSucceeded(event.data.object as any);
        break;

      case "invoice.payment_failed":
        await this.handlePaymentFailed(event.data.object as any);
        break;

      default:
        console.log(`Unhandled event type: ${event.type}`);
    }
  }

  private async handleCheckoutCompleted(session: any): Promise<void> {
    const { userId, planId, billingCycle } = session.metadata!;
    
    if (!userId || !planId) {
      throw new Error("Missing metadata in checkout session");
    }

    const subscription = await this.stripe.subscriptions.retrieve(
      session.subscription as string
    );

    // Check if subscription already exists
    const existingSubscription = await db
      .select()
      .from(userSubscriptions)
      .where(eq(userSubscriptions.userId, userId))
      .limit(1);

    if (existingSubscription.length > 0) {
      // Update existing subscription
      await db
        .update(userSubscriptions)
        .set({
          planId,
          stripeSubscriptionId: subscription.id,
          status: subscription.status,
          billingCycle: billingCycle as any,
          currentPeriodStart: new Date(subscription.current_period_start * 1000),
          currentPeriodEnd: new Date(subscription.current_period_end * 1000),
          cancelAtPeriodEnd: false,
          canceledAt: null,
          updatedAt: new Date(),
        })
        .where(eq(userSubscriptions.userId, userId));
    } else {
      // Create new subscription
      await db
        .insert(userSubscriptions)
        .values({
          userId,
          planId,
          stripeSubscriptionId: subscription.id,
          stripeCustomerId: session.customer as string,
          status: subscription.status,
          billingCycle: billingCycle as any,
          currentPeriodStart: new Date(subscription.current_period_start * 1000),
          currentPeriodEnd: new Date(subscription.current_period_end * 1000),
        });
    }
  }

  private async handleSubscriptionUpdated(subscription: any): Promise<void> {
    await db
      .update(userSubscriptions)
      .set({
        status: subscription.status,
        currentPeriodStart: new Date(subscription.current_period_start * 1000),
        currentPeriodEnd: new Date(subscription.current_period_end * 1000),
        cancelAtPeriodEnd: subscription.cancel_at_period_end,
        canceledAt: subscription.canceled_at ? new Date(subscription.canceled_at * 1000) : null,
        updatedAt: new Date(),
      })
      .where(eq(userSubscriptions.stripeSubscriptionId, subscription.id));
  }

  private async handleSubscriptionDeleted(subscription: any): Promise<void> {
    await db
      .update(userSubscriptions)
      .set({
        status: "canceled",
        canceledAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(userSubscriptions.stripeSubscriptionId, subscription.id));
  }

  private async handlePaymentSucceeded(_invoice: any): Promise<void> {
    // Update invoice status in database if we track invoices
    // This is mostly handled by subscription status updates
  }

  private async handlePaymentFailed(_invoice: any): Promise<void> {
    // Handle failed payments - could send notifications, update subscription status, etc.
    // For now, Stripe will handle dunning management
  }

  /**
   * Calculate cost of tokens based on AI provider and model
   */
  calculateTokenCost(
    provider: string,
    model: string = "default",
    tokens: number
  ): number {
    // Cost per 1k tokens in cents
    const costPer1kTokens: Record<string, Record<string, number>> = {
      openai: {
        "gpt-4": 6, // Average of input (3¢) and output (6¢)
        "gpt-4-turbo": 3, // Average of input (1¢) and output (3¢)
        "gpt-3.5-turbo": 0.15, // Average of input (0.1¢) and output (0.2¢)
        "default": 3,
      },
      anthropic: {
        "claude-3-opus": 4.5, // Average of input (1.5¢) and output (7.5¢)
        "claude-3-sonnet": 0.9, // Average of input (0.3¢) and output (1.5¢)
        "claude-3-haiku": 0.15, // Average of input (0.025¢) and output (0.125¢)
        "default": 0.9,
      },
      openrouter: {
        "default": 1, // Average cost for various models
      },
    };

    const providerCosts = costPer1kTokens[provider.toLowerCase()];
    if (!providerCosts) {
      // Fallback cost for unknown providers
      return Math.round((tokens / 1000) * 2); // 2 cents per 1k tokens
    }

    const modelCost = providerCosts[model] || providerCosts.default || 2;
    return Math.round((tokens / 1000) * modelCost);
  }

  /**
   * Create Stripe customer portal session
   */
  async createPortalSession(userId: string): Promise<{ url: string }> {
    const subscription = await this.getUserSubscription(userId);
    if (!subscription?.stripeCustomerId) {
      throw new Error("No Stripe customer found");
    }

    const session = await this.stripe.billingPortal.sessions.create({
      customer: subscription.stripeCustomerId,
      return_url: `${process.env.WEB_URL}/dashboard/settings?tab=billing`,
    });

    return { url: session.url };
  }
}
