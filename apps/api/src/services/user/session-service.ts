import { nanoid } from "nanoid";

import { redis } from "../../redis";

const SESSION_TTL = 60 * 60 * 24 * 7;

export interface SessionMetadata {
  id: string;
  userId: string;
  deviceName: string;
  ipAddress: string;
  userAgent: string;
  createdAt: string;
  lastActiveAt: string;
  refreshTokenKey: string;
}

function parseDeviceName(userAgent: string): string {
  if (!userAgent) return "Unknown device";
  if (/iPhone|Android|Mobile/i.test(userAgent)) return "Mobile device";
  if (/Mac OS/i.test(userAgent)) return "Mac";
  if (/Windows/i.test(userAgent)) return "Windows PC";
  if (/Linux/i.test(userAgent)) return "Linux";
  return "Web browser";
}

export async function createSession(
  userId: string,
  refreshToken: string,
  ipAddress: string,
  userAgent: string,
): Promise<string> {
  const sessionId = nanoid();
  const now = new Date().toISOString();
  const refreshTokenKey = `refresh_token:${userId}:${refreshToken}`;

  const meta: SessionMetadata = {
    id: sessionId,
    userId,
    deviceName: parseDeviceName(userAgent),
    ipAddress,
    userAgent,
    createdAt: now,
    lastActiveAt: now,
    refreshTokenKey,
  };

  await redis.set(`session:${sessionId}`, JSON.stringify(meta), "EX", SESSION_TTL);
  await redis.sadd(`user_sessions:${userId}`, sessionId);
  await redis.set(refreshTokenKey, sessionId, "EX", SESSION_TTL);

  return sessionId;
}

export async function touchSession(sessionId: string): Promise<void> {
  const raw = await redis.get(`session:${sessionId}`);
  if (!raw) return;

  const meta = JSON.parse(raw) as SessionMetadata;
  meta.lastActiveAt = new Date().toISOString();
  await redis.set(`session:${sessionId}`, JSON.stringify(meta), "EX", SESSION_TTL);
}

export async function updateSessionRefreshToken(
  sessionId: string,
  userId: string,
  oldRefreshToken: string,
  newRefreshToken: string,
): Promise<void> {
  const raw = await redis.get(`session:${sessionId}`);
  if (!raw) return;

  const meta = JSON.parse(raw) as SessionMetadata;
  await redis.del(`refresh_token:${userId}:${oldRefreshToken}`);

  meta.refreshTokenKey = `refresh_token:${userId}:${newRefreshToken}`;
  meta.lastActiveAt = new Date().toISOString();
  await redis.set(`session:${sessionId}`, JSON.stringify(meta), "EX", SESSION_TTL);
  await redis.set(meta.refreshTokenKey, sessionId, "EX", SESSION_TTL);
}

export async function getSessionIdFromRefreshToken(
  userId: string,
  refreshToken: string,
): Promise<string | null> {
  return redis.get(`refresh_token:${userId}:${refreshToken}`);
}

export async function listSessions(userId: string): Promise<SessionMetadata[]> {
  const ids = await redis.smembers(`user_sessions:${userId}`);
  const sessions: SessionMetadata[] = [];

  for (const id of ids) {
    const raw = await redis.get(`session:${id}`);
    if (raw) {
      sessions.push(JSON.parse(raw) as SessionMetadata);
    } else {
      await redis.srem(`user_sessions:${userId}`, id);
    }
  }

  return sessions.sort(
    (a, b) =>
      new Date(b.lastActiveAt).getTime() - new Date(a.lastActiveAt).getTime(),
  );
}

export async function revokeSession(
  userId: string,
  sessionId: string,
): Promise<boolean> {
  const raw = await redis.get(`session:${sessionId}`);
  if (!raw) return false;

  const meta = JSON.parse(raw) as SessionMetadata;
  if (meta.userId !== userId) return false;

  await redis.del(meta.refreshTokenKey);
  await redis.del(`session:${sessionId}`);
  await redis.srem(`user_sessions:${userId}`, sessionId);
  return true;
}

export async function revokeOtherSessions(
  userId: string,
  currentSessionId: string,
): Promise<number> {
  const sessions = await listSessions(userId);
  let revoked = 0;

  for (const session of sessions) {
    if (session.id !== currentSessionId) {
      const ok = await revokeSession(userId, session.id);
      if (ok) revoked += 1;
    }
  }

  return revoked;
}
