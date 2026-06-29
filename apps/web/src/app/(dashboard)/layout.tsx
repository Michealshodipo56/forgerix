"use client";

import React, { useState } from "react";
import { Navbar } from "@/components/layout/Navbar";
import { Sidebar } from "@/components/layout/Sidebar";
import styles from "./layout.module.css";

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  // Note: Future auth checks will wrap this output
  return (
    <div className={styles.layout}>
      <Navbar onMenuClick={() => setSidebarOpen(!sidebarOpen)} />
      <div className={styles.mainWrapper}>
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <main className={styles.content}>{children}</main>
      </div>
    </div>
  );
}
