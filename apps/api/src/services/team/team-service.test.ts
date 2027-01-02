import { PGlite } from "@electric-sql/pglite";
import { drizzle, type PgliteDatabase } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";

const state = vi.hoisted(() => ({ db: undefined as PgliteDatabase<typeof import("../../db/schema")> | undefined }));
vi.mock("../../db", () => ({ get db() { return state.db; } }));
vi.mock("../user", () => ({ getUserIdentity: (id: string) => Promise.resolve({ id, name: id, email: id + "@example.invalid" }) }));
import * as schema from "../../db/schema";
import { acceptInvite, createInvite, getInvitePreview, getOrCreateMyTeam, removeMember, updateMemberRole } from "./team-service";

const db = new PGlite();
beforeAll(async () => {
  await db.waitReady;
  state.db = drizzle(db, { schema });
  await db.exec(`
    CREATE TYPE team_role AS ENUM ('owner','editor','viewer');
    CREATE TYPE team_member_status AS ENUM ('invited','active');
    CREATE TABLE teams (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      name varchar(128) NOT NULL,
      owner_id text NOT NULL,
      created_at timestamptz DEFAULT now()
    );
    CREATE TABLE team_members (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      team_id uuid NOT NULL REFERENCES teams(id) ON DELETE CASCADE,
      user_id text,
      invited_email varchar(255),
      role team_role NOT NULL DEFAULT 'editor',
      status team_member_status NOT NULL DEFAULT 'invited',
      invited_at timestamptz DEFAULT now(),
      joined_at timestamptz,
      UNIQUE(team_id, user_id)
    );
  `);
}, 20_000);
afterAll(async () => { await db.close(); });

describe("personal workspace and single-use team invitation", () => {
  it("creates one personal workspace and owner membership during concurrent first access", async () => {
    const [a, b] = await Promise.all([getOrCreateMyTeam("qa-owner"), getOrCreateMyTeam("qa-owner")]);
    expect(a.team.id).toBe(b.team.id);
    const result = await db.query<{ count: number }>("select count(*)::int as count from teams where owner_id='qa-owner'");
    expect(result.rows[0].count).toBe(1);
    expect((await getOrCreateMyTeam("qa-owner")).members.filter(member => member.role === "owner")).toHaveLength(1);
  });

  it("accepts a link exactly once, prevents role takeover, and restricts member controls to the owner", async () => {
    const invite = await createInvite("qa-owner", { role: "editor" });
    expect((await getInvitePreview(invite.inviteId)).alreadyUsed).toBe(false);
    const attempts = await Promise.allSettled([
      acceptInvite(invite.inviteId, "qa-editor-a"),
      acceptInvite(invite.inviteId, "qa-editor-b"),
    ]);
    expect(attempts.filter(result => result.status === "fulfilled")).toHaveLength(1);
    expect(attempts.filter(result => result.status === "rejected")).toHaveLength(1);
    expect((await getInvitePreview(invite.inviteId)).alreadyUsed).toBe(true);
    const team = await getOrCreateMyTeam("qa-owner");
    const member = team.members.find(item => item.id === invite.inviteId);
    expect(member?.status).toBe("active");
    expect(["qa-editor-a","qa-editor-b"]).toContain(member?.userId);
    await expect(updateMemberRole("qa-stranger", invite.inviteId, "viewer")).rejects.toThrow("Member not found");
    await expect(removeMember("qa-stranger", invite.inviteId)).rejects.toThrow("Member not found");
    expect((await updateMemberRole("qa-owner", invite.inviteId, "viewer")).role).toBe("viewer");
    await removeMember("qa-owner", invite.inviteId);
    expect((await getOrCreateMyTeam("qa-owner")).members).toHaveLength(1);
    await expect(getInvitePreview(invite.inviteId)).rejects.toThrow("Invite not found");
  });

  it("does not duplicate memberships when two different invites target the same account", async () => {
    const a = await createInvite("qa-owner", { role: "editor" });
    const b = await createInvite("qa-owner", { role: "editor" });
    await Promise.all([acceptInvite(a.inviteId, "qa-editor-c"), acceptInvite(b.inviteId, "qa-editor-c")]);
    const rows = (await getOrCreateMyTeam("qa-owner")).members.filter(member => member.userId === "qa-editor-c");
    expect(rows).toHaveLength(1);
  });
});
