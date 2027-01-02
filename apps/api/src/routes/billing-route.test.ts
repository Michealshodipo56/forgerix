import Fastify from "fastify";
import { describe, expect, it, vi } from "vitest";
import { registerTestJwt, signTestJwt } from "../test/test-auth";

const service = vi.hoisted(() => ({
  getSubscriptionPlans: vi.fn(() => Promise.resolve([])),
  handleWebhook: vi.fn(() => Promise.resolve(undefined)),
}));
vi.mock("../services/billing", () => ({ billingService: service }));
import billingRoutes from "./billing";

describe("billing routes stay fail-closed through Fastify migration", () => {
  it("requires authentication and never passes reconstructed JSON to the webhook handler", async () => {
    const server = Fastify();
    registerTestJwt(server);
    await server.register(billingRoutes, { prefix: "/api/v1" });
    try {
      const plans = "/api/v1/billing/plans";
      expect((await server.inject({ method: "GET", url: plans })).statusCode).toBe(401);
      expect(service.getSubscriptionPlans).not.toHaveBeenCalled();
      const authorization = `Bearer ${await signTestJwt("qa-user")}`;
      expect((await server.inject({ method: "GET", url: plans, headers: { authorization } })).statusCode).toBe(200);
      const webhook = {
        method: "POST" as const,
        url: "/api/v1/billing/webhook",
        headers: { "stripe-signature": "synthetic-only" },
        payload: { type: "synthetic-only" },
      };
      expect((await server.inject(webhook)).statusCode).toBe(401);
      expect((await server.inject({ ...webhook, headers: { ...webhook.headers, authorization } })).statusCode).toBe(503);
      expect(service.handleWebhook).not.toHaveBeenCalled();
    } finally {
      await server.close();
    }
  });
});
