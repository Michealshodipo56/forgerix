"use client";

import { usePathname } from "next/navigation";

import { PageTransition } from "@/components/layout/PageTransition";

/** Root template — only animates top-level routes (landing, shared links). */
export default function RootTemplate({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const useRootTransition =
    pathname === "/" || pathname?.startsWith("/shared/");

  if (!useRootTransition) {
    return <>{children}</>;
  }

  return <PageTransition variant="default">{children}</PageTransition>;
}
