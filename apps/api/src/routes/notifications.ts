import type { FastifyPluginCallback } from "fastify";
import { z } from "zod";

import {
  clearInbox,
  listInbox,
  markInboxRead,
} from "../services/notifications/inbox";

const notificationRoutes: FastifyPluginCallback = (server, _opts, done) => {
  server.addHook("preValidation", async (request, reply) => {
    try {
      await request.jwtVerify();
    } catch {
      return reply.code(401).send({ error: "Unauthorized" });
    }
  });

  server.addHook("onRequest", (_request, reply, done) => {
    void reply.header("Cache-Control", "private, no-store");
    done();
  });

  server.get("/notifications", async (request) => {
    const inbox = await listInbox(request.user.sub);
    return { success: true, data: inbox };
  });

  server.patch("/notifications/read-all", async (request) => {
    await markInboxRead(request.user.sub);
    return { success: true };
  });

  server.patch("/notifications/:id/read", async (request, reply) => {
    const params = z
      .object({ id: z.string().uuid() })
      .safeParse(request.params);
    if (!params.success)
      return reply.code(400).send({ error: "Invalid notification" });
    await markInboxRead(request.user.sub, params.data.id);
    return { success: true };
  });

  server.delete("/notifications", async (request) => {
    await clearInbox(request.user.sub);
    return { success: true };
  });
  done();
};

export default notificationRoutes;
