"use client";

import "../polyfill";
import { createAuthClient } from "@neondatabase/auth/next";

// Export with different pattern to avoid inference issues
export const authClient = createAuthClient() as any;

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
