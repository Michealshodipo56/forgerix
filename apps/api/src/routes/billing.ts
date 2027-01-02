import type { FastifyInstance, FastifyRequest, FastifyReply } from "fastify";
import { z } from "zod";

import { billingService } from "../services/billing";

const createSubscriptionSchema = z.object({
  planId: z.string().min(1),
  billingCycle: z.enum(["monthly", "yearly"]),
  paymentMethodId: z.string().optional(),
});

const addPaymentMethodSchema = z.object({
  stripePaymentMethodId: z.string().min(1),
});

export default async function billingRoutes(server: FastifyInstance) {
  // Authentication hook for all billing routes
  server.addHook("preValidation", async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch (_err) {
      void reply.status(401).send({ error: "Unauthorized" });
    }
  });

  /**
   * Get subscription plans
   * GET /api/v1/billing/plans
   */
  await server.get(
    "/billing/plans",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const plans = await billingService.getSubscriptionPlans();

        return reply.send({
          success: true,
          data: plans,
        });
      } catch (error) {
        server.log.error(error);
        return reply.code(500).send({
          success: false,
          error: error instanceof Error ? error.message : "Internal server error",
        });
      }
    }
  );

  /**
   * Get current subscription
   * GET /api/v1/billing/subscription
   */
  await server.get(
    "/billing/subscription",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const subscription = await billingService.getUserSubscription(user.sub);

        return reply.send({
          success: true,
          data: subscription,
        });
      } catch (error) {
        server.log.error(error);
        return reply.code(500).send({
          success: false,
          error: error instanceof Error ? error.message : "Internal server error",
        });
      }
    }
  );

  /**
   * Create subscription
   * POST /api/v1/billing/subscription
   */
  await server.post(
    "/billing/subscription",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const data = createSubscriptionSchema.parse(request.body);

        const result = await billingService.createSubscription(
          user.sub,
          data.planId,
          data.billingCycle,
          data.paymentMethodId
        );

        return reply.send({
          success: true,
          data: result,
          message: "Checkout session created",
        });
      } catch (error) {
        server.log.error(error);
        if (error instanceof z.ZodError) {
          return reply.code(400).send({
            success: false,
            error: "Invalid request data",
            details: error.issues,
          });
        }
        return reply.code(400).send({
          success: false,
          error: error instanceof Error ? error.message : "Failed to create subscription",
        });
      }
    }
  );

  /**
   * Cancel subscription
   * DELETE /api/v1/billing/subscription
   */
  await server.delete(
    "/billing/subscription",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const { cancelAtPeriodEnd } = request.query as { cancelAtPeriodEnd?: string };

        await billingService.cancelSubscription(
          user.sub,
          cancelAtPeriodEnd !== "false"
        );

        return reply.send({
          success: true,
          message: "Subscription canceled successfully",
        });
      } catch (error) {
        server.log.error(error);
        return reply.code(400).send({
          success: false,
          error: error instanceof Error ? error.message : "Failed to cancel subscription",
        });
      }
    }
  );

  /**
   * Get payment methods
   * GET /api/v1/billing/payment-methods
   */
  await server.get(
    "/billing/payment-methods",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const paymentMethods = await billingService.getUserPaymentMethods(user.sub);

        return reply.send({
          success: true,
          data: paymentMethods,
        });
      } catch (error) {
        server.log.error(error);
        return reply.code(500).send({
          success: false,
          error: error instanceof Error ? error.message : "Internal server error",
        });
      }
    }
  );

  /**
   * Add payment method
   * POST /api/v1/billing/payment-methods
   */
  await server.post(
    "/billing/payment-methods",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const data = addPaymentMethodSchema.parse(request.body);

        const paymentMethod = await billingService.addPaymentMethod(
          user.sub,
          data.stripePaymentMethodId
        );

        return reply.code(201).send({
          success: true,
          data: paymentMethod,
          message: "Payment method added successfully",
        });
      } catch (error) {
        server.log.error(error);
        if (error instanceof z.ZodError) {
          return reply.code(400).send({
            success: false,
            error: "Invalid request data",
            details: error.issues,
          });
        }
        return reply.code(400).send({
          success: false,
          error: error instanceof Error ? error.message : "Failed to add payment method",
        });
      }
    }
  );

  /**
   * Remove payment method
   * DELETE /api/v1/billing/payment-methods/:paymentMethodId
   */
  await server.delete(
    "/billing/payment-methods/:paymentMethodId",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const { paymentMethodId } = request.params as { paymentMethodId: string };

        await billingService.removePaymentMethod(user.sub, paymentMethodId);

        return reply.send({
          success: true,
          message: "Payment method removed successfully",
        });
      } catch (error) {
        server.log.error(error);
        return reply.code(400).send({
          success: false,
          error: error instanceof Error ? error.message : "Failed to remove payment method",
        });
      }
    }
  );

  /**
   * Get usage information
   * GET /api/v1/billing/usage
   */
  await server.get(
    "/billing/usage",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const { billingPeriod } = request.query as { billingPeriod?: string };

        const usage = await billingService.getUserUsage(user.sub, billingPeriod);
        const subscription = await billingService.getUserSubscription(user.sub);

        return reply.send({
          success: true,
          data: {
            // JSON cannot serialize native bigint values; preserve token precision.
            usage: usage ? { ...usage, tokensUsed: String(usage.tokensUsed) } : null,
            limits: subscription?.plan?.limits ? { ...subscription.plan.limits, monthly_generations: 0 } : null,
          },
        });
      } catch (error) {
        server.log.error(error);
        return reply.code(500).send({
          success: false,
          error: error instanceof Error ? error.message : "Internal server error",
        });
      }
    }
  );

  /**
   * Create customer portal session
   * POST /api/v1/billing/portal
   */
  await server.post(
    "/billing/portal",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const user = request.user as { sub: string };
        const result = await billingService.createPortalSession(user.sub);

        return reply.send({
          success: true,
          data: result,
          message: "Portal session created",
        });
      } catch (error) {
        server.log.error(error);
        return reply.code(400).send({
          success: false,
          error: error instanceof Error ? error.message : "Failed to create portal session",
        });
      }
    }
  );

  /**
   * Stripe webhooks
   * POST /api/v1/billing/webhook
   */
  await server.post(
    "/billing/webhook",
    async (request: FastifyRequest, reply: FastifyReply) => {
      try {
        const signature = request.headers["stripe-signature"] as string;
        
        if (!signature) {
          return reply.code(400).send({
            success: false,
            error: "Missing stripe-signature header",
          });
        }

        // Do not verify a reconstructed JSON body: Stripe signatures cover the original bytes.
        // Raw body support is not configured in this deployment; keep this route fail-closed.
        const rawBody = (request as FastifyRequest & { rawBody?: Buffer | string }).rawBody;
        if (rawBody === undefined) {
          return reply.code(503).send({ success: false, error: "Webhook raw-body verification is unavailable" });
        }
        await billingService.handleWebhook(rawBody, signature);

        return reply.send({
          success: true,
          message: "Webhook processed",
        });
      } catch (error) {
        server.log.error(error);
        return reply.code(400).send({
          success: false,
          error: error instanceof Error ? error.message : "Webhook processing failed",
        });
      }
    }
  );
}
