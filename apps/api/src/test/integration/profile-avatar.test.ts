import { PGlite } from "@electric-sql/pglite";
import { drizzle, type PgliteDatabase } from "drizzle-orm/pglite";
import { eq } from "drizzle-orm";
import multipart from "@fastify/multipart";
import Fastify from "fastify";
import { encode } from "jpeg-js";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ db: undefined as PgliteDatabase<typeof import("../../db/schema")> | undefined }));
vi.mock("../../db", () => ({ get db() { return state.db; } }));
vi.mock("../../services/user/identity-service", async () => {
  const { userProfiles } = await import("../../db/schema");
  return {
    getUserIdentity: (id: string) => Promise.resolve({ id, name: `Synthetic ${id}`, email: `${id}@example.invalid` }),
    ensureUserProfile: async (id: string) => {
      const db = state.db;
      await db.insert(userProfiles).values({ userId: id }).onConflictDoNothing();
      return (await db.select().from(userProfiles).where(eq(userProfiles.userId, id)))[0];
    },
  };
});
vi.mock("../../services/user", async () => ({
  profileService: (await import("../../services/user/profile-service")).profileService,
  syncGoogleAvatar: () => Promise.resolve(null),
}));
import * as schema from "../../db/schema";
import profileRoutes from "../../routes/profile";

const db = new PGlite();
beforeAll(async () => {
  await db.waitReady;
  state.db = drizzle(db, { schema });
  for (const item of [schema.planEnum, schema.roleEnum]) {
    await db.exec(`create type ${item.enumName} as enum (${item.enumValues.map(x => "'" + x + "'").join(",")})`);
  }
  await db.exec(`create table user_profiles (
    user_id text primary key, plan plan default 'free' not null, free_projects_completed integer default 0 not null,
    role role default 'user' not null, title varchar(128), avatar_url text,
    two_factor_enabled boolean default false not null, two_factor_secret text,
    created_at timestamptz default now(), updated_at timestamptz default now()
  )`);
}, 20000);
afterAll(async () => { await db.close(); });

async function app() {
  const server = Fastify();
  server.decorateRequest("user", null);
  // Isolated request identity boundary; real Neon JWT verification is tested separately.
  server.decorateRequest("jwtVerify", function () {
    const id = this.headers["x-synthetic-account"];
    if (id !== "owner" && id !== "other") throw new Error("Unauthorized");
    this.user = { sub: id };
    return Promise.resolve(this.user);
  });
  await server.register(multipart);
  await server.register(profileRoutes);
  return server;
}
function upload(data: Buffer, mime = "image/jpeg") {
  const boundary = "synthetic-avatar-fixture";
  return {
    method: "POST" as const, url: "/auth/avatar-thumbnail",
    headers: { "content-type": `multipart/form-data; boundary=${boundary}`, "x-synthetic-account": "owner" },
    payload: Buffer.concat([
      Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="avatar.jpg"\r\nContent-Type: ${mime}\r\n\r\n`),
      data, Buffer.from(`\r\n--${boundary}--\r\n`),
    ]),
  };
}

describe("profile thumbnails persist in shared account storage", () => {
  it("stores a real thumbnail, survives a fresh service, stays private and is removable", async () => {
    const first = await app();
    const bytes = encode({ width: 128, height: 128, data: Buffer.alloc(128 * 128 * 4, 150) }, 75).data;
    const owner = { "x-synthetic-account": "owner" };
    const other = { "x-synthetic-account": "other" };
    let url: string;
    try {
      expect((await first.inject({ ...upload(bytes), headers: { "content-type": upload(bytes).headers["content-type"] } })).statusCode).toBe(401);
      expect((await first.inject(upload(Buffer.alloc(33000)))).statusCode).toBe(400);
      const saved = await first.inject(upload(bytes));
      expect(saved.statusCode).toBe(200);
      expect(saved.headers["cache-control"]).toBe("private, no-store");
      url = saved.json<{ user: { avatarUrl: string | null } }>().user.avatarUrl;
      expect(url).toMatch(/^data:image\/jpeg;base64,/);
      expect((await state.db.select().from(schema.userProfiles).where(eq(schema.userProfiles.userId, "owner")))[0].avatarUrl).toBe(url);
    } finally { await first.close(); }
    const fresh = await app();
    try {
      expect((await fresh.inject({ url: "/auth/profile", headers: owner })).json<{ user: { avatarUrl: string | null } }>().user.avatarUrl).toBe(url);
      expect((await fresh.inject({ url: "/auth/profile", headers: other })).json<{ user: { avatarUrl: string | null } }>().user.avatarUrl).toBeNull();
      expect((await fresh.inject({ url: "/auth/profile" })).statusCode).toBe(401);
      expect((await fresh.inject({ method: "POST", url: "/auth/sync-google-avatar", headers: owner })).json<{ avatarUrl: string | null }>().avatarUrl).toBe(url);
      expect((await fresh.inject({ method: "DELETE", url: "/auth/avatar", headers: other })).statusCode).toBe(200);
      expect((await fresh.inject({ url: "/auth/profile", headers: owner })).json<{ user: { avatarUrl: string | null } }>().user.avatarUrl).toBe(url);
      expect((await fresh.inject({ method: "DELETE", url: "/auth/avatar", headers: owner })).json<{ user: { avatarUrl: string | null } }>().user.avatarUrl).toBeNull();
    } finally { await fresh.close(); }
  });
});
