"use client";

import Link from "next/link";
import React, { type ComponentProps } from "react";

import { useAuth } from "@/lib/auth";

/** Landing-page app links respect the provider-restored session. */
export function AppEntryLink({ href, ...props }: ComponentProps<typeof Link>) {
  const { user } = useAuth();
  const destination =
    user && (href === "/login" || href === "/register")
      ? "/dashboard"
      : href;

  return <Link href={destination} {...props} />;
}
