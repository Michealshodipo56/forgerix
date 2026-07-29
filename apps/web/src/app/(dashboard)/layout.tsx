"use client";

import React, { useState } from "react";

import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { BackgroundParticles } from "@/components/layout/BackgroundParticles";
import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";

import styles from "./layout.module.css";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <ProtectedRoute>
      <div className={styles.layout}>
        <BackgroundParticles />
        <Sidebar
          isOpen={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          onNewProjectClick={() => {
            const btn = document.getElementById("initialize-project-btn");
            if (btn) btn.click();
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
