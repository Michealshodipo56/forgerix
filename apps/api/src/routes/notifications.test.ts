import Fastify, { type FastifyInstance, type FastifyRequest } from "fastify";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import notificationRoutes from "./notifications";

const inbox = vi.hoisted(() => ({
  listInbox: vi.fn(),
  markInboxRead: vi.fn(),
  clearInbox: vi.fn(),
}));

vi.mock("../services/notifications/inbox", () => inbox);

describe("notification inbox", () => {
  let server: FastifyInstance;
  const account = "account-inbox-fixture";
  const id = "b64efadd-fcbe-4c84-8c03-0dafa91fcee1";

  beforeEach(async () => {
    vi.resetAllMocks();
    server = Fastify();
    server.decorateRequest("user", null);
    server.decorateRequest("jwtVerify", function (this: FastifyRequest) {
      if (this.headers.authorization !== "Bearer inbox-fixture") {
        throw new Error("A fixture session is required");
      }
      const user = { sub: account };
      this.user = user;
      return Promise.resolve(user);
    });
    await server.register(notificationRoutes, { prefix: "/api/v1" });
  });

  afterEach(async () => {
    await server.close();
  });

  it("returns the signed-in account's private inbox without caching", async () => {
    const data = {
      items: [
        {
          id,
          title: "Blueprint ready",
          sub: "Review your project",
          type: "project",
          link: "/dashboard/projects/fixture",
          read: false,
          createdAt: "2026-12-09T10:02:00.000Z",
        },
      ],
      unreadCount: 1,
    };
    inbox.listInbox.mockResolvedValue(data);

    const res = await server.inject({
      method: "GET",
      url: "/api/v1/notifications",
      headers: { authorization: "Bearer inbox-fixture" },
    });

    expect(res.statusCode).toBe(200);
    expect(res.headers["cache-control"]).toBe("private, no-store");
    expect(res.json()).toEqual({ success: true, data });
    expect(inbox.listInbox.mock.calls).toEqual([[account]]);
  });

  it("marks one or all items, and clears only the signed-in account", async () => {
    const headers = { authorization: "Bearer inbox-fixture" };
    const one = await server.inject({
      method: "PATCH",
      url: `/api/v1/notifications/${id}/read`,
      headers,
    });
    const all = await server.inject({
      method: "PATCH",
      url: "/api/v1/notifications/read-all",
      headers,
    });
    const clear = await server.inject({
      method: "DELETE",
      url: "/api/v1/notifications",
      headers,
    });
    expect([one.statusCode, all.statusCode, clear.statusCode]).toEqual([
      200, 200, 200,
    ]);
    expect(inbox.markInboxRead.mock.calls).toEqual([[account, id], [account]]);
    expect(inbox.clearInbox.mock.calls).toEqual([[account]]);
  });

  it("does not read an inbox for a signed-out request", async () => {
    const res = await server.inject({
      method: "GET",
      url: "/api/v1/notifications",
    });
    expect(res.statusCode).toBe(401);
    expect(inbox.listInbox).not.toHaveBeenCalled();
  });
});
