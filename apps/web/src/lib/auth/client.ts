"use client";

import "../polyfill";
import { createAuthClient } from "@neondatabase/auth/next";

export const authClient: ReturnType<typeof createAuthClient> = createAuthClient();

// Define Session type explicitly
export type Session = {
  user?: {
    id: string;
    email?: string;
    name?: string;
    [key: string]: any;
  };
  [key: string]: any;
} | null;
