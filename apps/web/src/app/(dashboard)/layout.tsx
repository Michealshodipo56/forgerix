"use client";

import dynamic from "next/dynamic";
import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";

import { migrateLegacyLocalKeyToAccount } from "@/lib/accountAiKey";

import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";

import styles from "./layout.module.css";

// Lazy load BackgroundParticles to improve initial page load and navigation
const BackgroundParticles = dynamic(
  () => import("@/components/layout/BackgroundParticles").then(mod => ({ default: mod.BackgroundParticles })),
  { ssr: false }
);

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const router = useRouter();

  useEffect(() => {
    void migrateLegacyLocalKeyToAccount();
  }, []);

  return (
    <ProtectedRoute>
      <div className={styles.layout}>
        <BackgroundParticles />
        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onNewProjectClick={() => {
            router.push("/dashboard/projects/new");
          }}
        />
        <div className={styles.mainWrapper}>
          <Navbar onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
          <main id="main-content" className={styles.content}>
            {children}
          </main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
