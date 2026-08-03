"use client";

// Removed PageTransition for faster navigation - animations were causing 340ms+ delay
export default function DashboardTemplate({
  children,
}: {
  children: React.ReactNode;
}) {
  return <>{children}</>;
}
