"use client";

import React, { useState } from "react";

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

  return (
    <ProtectedRoute>
      <div className={styles.layout}>
        <Navbar onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
        <div className={styles.mainWrapper}>
          <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
          <main id="main-content" className={styles.content}>{children}</main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
