"use client";

import { createAuthClient } from "@neondatabase/auth/next";

// Create the client instance
const clientInstance = createAuthClient();

// Export with explicit type to resolve TypeScript inference issues
export const authClient = clientInstance as typeof clientInstance;

export type Session = Awaited<ReturnType<typeof authClient.getSession>>;
