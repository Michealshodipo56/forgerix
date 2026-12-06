"use client";

import { useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";

import { migrateLegacyLocalKeyToAccount } from "@/lib/accountAiKey";

import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";

import styles from "./layout.module.css";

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
      <div className={styles.layout} data-workspace>
        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onNewProjectClick={() => {
            router.push("/dashboard/projects/new");
          }}
        />
        <div className={styles.mainWrapper}>
          <Navbar onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
          <div className={styles.scrollRegion}>
            <main id="main-content" className={styles.content}>
              {children}
            </main>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
