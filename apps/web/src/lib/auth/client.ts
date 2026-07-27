"use client";

import { createAuthClient } from "@neondatabase/auth/next";

export const authClient = createAuthClient();

export type Session = Awaited<ReturnType<typeof authClient.getSession>>;
