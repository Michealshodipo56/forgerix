import { and, asc, eq, sql } from "drizzle-orm";

import { db } from "../../db";
import { teams, teamMembers } from "../../db/schema";
import { getUserIdentity } from "../user";

export interface TeamView {
  id: string;
  name: string;
  ownerId: string;
}

export interface TeamMemberView {
  id: string;
  userId: string | null;
  name: string | null;
  email: string | null;
  role: "owner" | "editor" | "viewer";
  status: "invited" | "active";
  invitedAt: string | null;
  joinedAt: string | null;
  isYou: boolean;
}

async function listMembers(teamId: string, requestingUserId: string): Promise<TeamMemberView[]> {
  const rows = await db
    .select()
    .from(teamMembers)
    .where(eq(teamMembers.teamId, teamId));

  const views: TeamMemberView[] = [];
  for (const row of rows) {
    const identity = row.userId ? await getUserIdentity(row.userId) : null;
    views.push({
      id: row.id,
      userId: row.userId,
      name: identity?.name ?? null,
      email: identity?.email ?? row.invitedEmail ?? null,
      role: row.role,
      status: row.status,
      invitedAt: row.invitedAt ? row.invitedAt.toISOString() : null,
      joinedAt: row.joinedAt ? row.joinedAt.toISOString() : null,
      isYou: row.userId === requestingUserId,
    });
  }

  return views.sort((a, b) => {
    if (a.role === "owner") return -1;
    if (b.role === "owner") return 1;
    return (a.invitedAt ?? "").localeCompare(b.invitedAt ?? "");
  });
}

/**
 * Every user gets exactly one implicit personal workspace — there's no
 * team-switcher UI, so this resolves (creating on first access) the single
 * team a user owns. A dedicated "owner" row is kept in team_members too, so
 * the members list is a single uniform source of truth.
 */
export async function getOrCreateMyTeam(
  userId: string,
): Promise<{ team: TeamView; members: TeamMemberView[] }> {
  let [team] = await db.select().from(teams).where(eq(teams.ownerId, userId)).orderBy(asc(teams.createdAt)).limit(1);

  if (!team) {
    const identity = await getUserIdentity(userId);
    const name = (identity?.name ? `${identity.name}'s Workspace` : "My Workspace").slice(0, 128);
    // The original schema allows multiple team rows for an owner. Serialize
    // lazy creation across concurrent sessions/hosts without a DB migration.
    team = await db.transaction(async tx => {
      await tx.execute(sql`select pg_advisory_xact_lock(hashtext(${"forgerix-personal-workspace:" + userId}))`);
      const [existing] = await tx.select().from(teams).where(eq(teams.ownerId, userId)).orderBy(asc(teams.createdAt)).limit(1);
      if (existing) return existing;
      const [created] = await tx.insert(teams).values({ name, ownerId: userId }).returning();
      return created;
    });
  }

  await db
    .insert(teamMembers)
    .values({ teamId: team.id, userId, role: "owner", status: "active", joinedAt: new Date() })
    .onConflictDoNothing();

  const members = await listMembers(team.id, userId);
  return { team: { id: team.id, name: team.name, ownerId: team.ownerId }, members };
}

export async function createInvite(
  requestingUserId: string,
  opts: { email?: string; role: "editor" | "viewer" },
): Promise<{ inviteId: string; teamName: string }> {
  const { team } = await getOrCreateMyTeam(requestingUserId);
  if (team.ownerId !== requestingUserId) {
    throw new Error("Only the workspace owner can invite members");
  }

  const [invite] = await db
    .insert(teamMembers)
    .values({
      teamId: team.id,
      invitedEmail: opts.email?.trim() || null,
      role: opts.role,
      status: "invited",
    })
    .returning();

  return { inviteId: invite.id, teamName: team.name };
}

export async function getInvitePreview(
  inviteId: string,
): Promise<{ teamName: string; role: string; alreadyUsed: boolean }> {
  const [row] = await db.select().from(teamMembers).where(eq(teamMembers.id, inviteId)).limit(1);
  if (!row) throw new Error("Invite not found");

  const [team] = await db.select().from(teams).where(eq(teams.id, row.teamId)).limit(1);
  if (!team) throw new Error("Team not found");

  return { teamName: team.name, role: row.role, alreadyUsed: row.status !== "invited" };
}

/**
 * Link-based acceptance: whoever holds the invite link and is logged in can
 * accept it (no email verification loop, per the "in-app link, no email"
 * design). If the accepting user is already a member of that team through
 * another row, the invite row is discarded rather than creating a duplicate.
 */
export async function acceptInvite(
  inviteId: string,
  userId: string,
): Promise<{ teamName: string }> {
  return db.transaction(async tx => {
    // The same invitation can be submitted by two clients at once. Lock
    // and re-check it inside the transaction; a spent link cannot overwrite
    // the member who accepted first.
    const [row] = await tx.select().from(teamMembers)
      .where(eq(teamMembers.id, inviteId)).for("update").limit(1);
    if (!row) throw new Error("Invite not found");
    if (row.status !== "invited") throw new Error("This invite has already been used");

    // Serializing acceptances for the team also prevents duplicate memberships
    // when the same account accepts two different invitations concurrently.
    const [team] = await tx.select().from(teams).where(eq(teams.id, row.teamId)).for("update").limit(1);
    if (!team) throw new Error("Team not found");
    const [existing] = await tx.select().from(teamMembers)
      .where(and(eq(teamMembers.teamId, row.teamId), eq(teamMembers.userId, userId))).limit(1);

    if (existing && existing.id !== row.id) {
      await tx.delete(teamMembers).where(eq(teamMembers.id, row.id));
    } else {
      const [accepted] = await tx.update(teamMembers)
        .set({ userId, status: "active", joinedAt: new Date() })
        .where(and(eq(teamMembers.id, inviteId), eq(teamMembers.status, "invited")))
        .returning({ id: teamMembers.id });
      if (!accepted) throw new Error("This invite has already been used");
    }
    return { teamName: team.name };
  });
}

export async function removeMember(requestingUserId: string, memberId: string): Promise<void> {
  const { team } = await getOrCreateMyTeam(requestingUserId);
  if (team.ownerId !== requestingUserId) {
    throw new Error("Only the workspace owner can remove members");
  }

  const [member] = await db
    .select()
    .from(teamMembers)
    .where(and(eq(teamMembers.id, memberId), eq(teamMembers.teamId, team.id)))
    .limit(1);
  if (!member) throw new Error("Member not found");
  if (member.userId === team.ownerId) throw new Error("Cannot remove the workspace owner");

  await db.delete(teamMembers).where(eq(teamMembers.id, memberId));
}

export async function updateMemberRole(
  requestingUserId: string,
  memberId: string,
  role: "editor" | "viewer",
): Promise<TeamMemberView> {
  const { team } = await getOrCreateMyTeam(requestingUserId);
  if (team.ownerId !== requestingUserId) {
    throw new Error("Only the workspace owner can change member roles");
  }

  const [member] = await db
    .select()
    .from(teamMembers)
    .where(and(eq(teamMembers.id, memberId), eq(teamMembers.teamId, team.id)))
    .limit(1);
  if (!member) throw new Error("Member not found");
  if (member.userId === team.ownerId) throw new Error("Cannot change the owner's role");

  await db.update(teamMembers).set({ role }).where(eq(teamMembers.id, memberId));

  const members = await listMembers(team.id, requestingUserId);
  const updated = members.find((m) => m.id === memberId);
  if (!updated) throw new Error("Member not found after update");
  return updated;
}
