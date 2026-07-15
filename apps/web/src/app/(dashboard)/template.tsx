"use client";

import { PageTransition } from "@/components/layout/PageTransition";

export default function DashboardTemplate({
  children,
}: {
  children: React.ReactNode;
}) {
  return <PageTransition variant="dashboard">{children}</PageTransition>;
}
