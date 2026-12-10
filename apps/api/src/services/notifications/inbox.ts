import { and, count, desc, eq } from "drizzle-orm";

import { db } from "../../db";
import { notifications, projects, userSettings } from "../../db/schema";

export async function listInbox(userId: string) {
  const [items, totals] = await Promise.all([
    db
      .select({
        id: notifications.id,
        title: notifications.title,
        sub: notifications.sub,
        type: notifications.type,
        link: notifications.link,
        read: notifications.read,
        createdAt: notifications.createdAt,
      })
      .from(notifications)
      .where(eq(notifications.userId, userId))
      .orderBy(desc(notifications.createdAt), desc(notifications.id))
      .limit(100),
    db
      .select({ unread: count() })
      .from(notifications)
      .where(
        and(eq(notifications.userId, userId), eq(notifications.read, false)),
      ),
  ]);
  return { items, unreadCount: totals[0]?.unread ?? 0 };
}

export async function markInboxRead(userId: string, id?: string) {
  const account = eq(notifications.userId, userId);
  await db
    .update(notifications)
    .set({ read: true })
    .where(id ? and(account, eq(notifications.id, id)) : account);
}

export async function clearInbox(userId: string) {
  await db.delete(notifications).where(eq(notifications.userId, userId));
}

export async function recordGenerationNotification(input: {
  jobId: string;
  userId: string;
  projectId: string;
  status: "completed" | "failed";
}) {
  const [row] = await db
    .select({ title: projects.title, preferences: userSettings.notifications })
    .from(projects)
    .leftJoin(userSettings, eq(userSettings.userId, input.userId))
    .where(eq(projects.id, input.projectId))
    .limit(1);
  if (!row) return;
  const preferences = row.preferences as {
    generationComplete?: boolean;
  } | null;
  if (preferences?.generationComplete === false) return;

  const completed = input.status === "completed";
  await db
    .insert(notifications)
    .values({
      // One inbox item for a generation job, even if completion is recorded again.
      id: input.jobId,
      userId: input.userId,
      title: completed ? "Blueprint ready" : "Blueprint generation stopped",
      sub: completed
        ? `“${row.title}” is ready to review.`
        : `Review “${row.title}” and retry unfinished documents.`,
      type: "project",
      link: completed
        ? `/dashboard/projects/${input.projectId}`
        : `/dashboard/projects/new?project=${input.projectId}`,
    })
    .onConflictDoNothing({ target: notifications.id });
}
