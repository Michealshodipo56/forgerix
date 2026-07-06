"use client";

import {
  LayoutDashboard,
  FolderKanban,
  FileText,
  LayoutTemplate,
  CreditCard,
  Settings,
  Search,
  Bell,
  TrendingUp,
} from "lucide-react";
import { LogoIcon } from "./icons";
import { Reveal, AnimatedCounter, useScrollParallax, motionStyles } from "./motion";
import styles from "./landing.module.css";

const sidebarItems = [
  { icon: LayoutDashboard, label: "Dashboard", active: true },
  { icon: FolderKanban, label: "Projects" },
  { icon: FileText, label: "Documents" },
  { icon: LayoutTemplate, label: "Templates" },
  { icon: CreditCard, label: "Billing" },
  { icon: Settings, label: "Settings" },
];

const stats = [
  { label: "Projects", value: "24", change: "+12%" },
  { label: "Documents", value: "186", change: "+8%" },
  { label: "Generations", value: "342", change: "+15%" },
  { label: "Success Rate", value: "98.9%", change: "+2.1%" },
];

const projects = [
  {
    name: "SaaS Analytics Platform",
    type: "Web Application",
    docs: "12",
    updated: "2 hours ago",
    status: "Completed",
  },
  {
    name: "E-commerce Dashboard",
    type: "Web Application",
    docs: "8",
    updated: "5 hours ago",
    status: "Completed",
  },
  {
    name: "Mobile Fitness App",
    type: "Mobile Application",
    docs: "15",
    updated: "Yesterday",
    status: "Completed",
  },
  {
    name: "API Gateway Service",
    type: "Backend Service",
    docs: "6",
    updated: "2 days ago",
    status: "Completed",
  },
];

const activities = [
  { text: "PRD updated for SaaS Analytics", time: "2 hours ago", color: "#007BFF" },
  { text: "AI generation completed", time: "4 hours ago", color: "#8A2BE2" },
  { text: "Project shared with team", time: "Yesterday", color: "#00D2FF" },
  { text: "Document exported to PDF", time: "2 days ago", color: "#22C55E" },
];

export function DashboardPreview() {
  const parallaxRef = useScrollParallax(0.06);

  return (
    <section className={styles.dashboardSection}>
      <div className={styles.container}>
        <Reveal variant="fade">
          <div
            ref={parallaxRef}
            className={`${styles.dashboardFrame} ${motionStyles.dashboardParallax}`}
          >
            <div className={styles.dashboardLayout}>
              <aside className={styles.dashboardSidebar}>
                <div className={styles.sidebarLogo}>
                  <LogoIcon size={24} />
                  <span className={styles.sidebarLogoText}>PromptForge</span>
                </div>
                <nav className={styles.sidebarNav}>
                  {sidebarItems.map((item) => {
                    const Icon = item.icon;
                    return (
                      <div
                        key={item.label}
                        className={`${styles.sidebarItem} ${item.active ? styles.sidebarItemActive : ""}`}
                      >
                        <Icon size={16} />
                        {item.label}
                      </div>
                    );
                  })}
                </nav>
                <div className={styles.sidebarUsage}>
                  <div className={styles.usageLabel}>This Month Usage</div>
                  <div className={styles.usageBar}>
                    <div className={styles.usageFill} />
                  </div>
                  <div className={styles.usagePercent}>91%</div>
                </div>
              </aside>

              <div className={styles.dashboardMain}>
                <div className={styles.dashboardTopBar}>
                  <div className={styles.searchBar}>
                    <Search size={14} />
                    Search projects, documents...
                  </div>
                  <div className={styles.topBarActions}>
                    <Bell size={18} color="rgba(255,255,255,0.5)" />
                    <div className={styles.avatarCircle} />
                  </div>
                </div>

                <div className={styles.statsRow}>
                  {stats.map((stat, index) => (
                    <Reveal key={stat.label} delay={index * 80} variant="up" inline>
                      <div className={styles.statCard}>
                        <div className={styles.statLabel}>{stat.label}</div>
                        <div className={styles.statValue}>
                          <AnimatedCounter value={stat.value} />
                        </div>
                        <div className={styles.statChange}>
                          <TrendingUp size={13} />
                          {stat.change}
                        </div>
                      </div>
                    </Reveal>
                  ))}
                </div>

                <div className={styles.dashboardContent}>
                  <div className={styles.projectsPanel}>
                    <div className={styles.panelHeader}>
                      <span>Recent Projects</span>
                      <button type="button" className={styles.viewAll}>
                        View All →
                      </button>
                    </div>
                    <div className={styles.tableHeader}>
                      <span>Project</span>
                      <span>Type</span>
                      <span>Documents</span>
                      <span>Updated</span>
                      <span>Status</span>
                    </div>
                    {projects.map((project) => (
                      <div key={project.name} className={styles.tableRow}>
                        <span className={styles.projectName}>{project.name}</span>
                        <span className={styles.projectType}>{project.type}</span>
                        <span>{project.docs}</span>
                        <span className={styles.projectType}>
                          {project.updated}
                        </span>
                        <span>
                          <span className={styles.statusBadge}>
                            {project.status}
                          </span>
                        </span>
                      </div>
                    ))}
                  </div>

                  <div className={styles.activityPanel}>
                    <div className={styles.panelHeader}>
                      <span>Recent Activity</span>
                    </div>
                    {activities.map((activity) => (
                      <div key={activity.text} className={styles.activityItem}>
                        <div
                          className={styles.activityDot}
                          style={{ background: activity.color }}
                        />
                        <div>
                          <div className={styles.activityText}>
                            {activity.text}
                          </div>
                          <div className={styles.activityTime}>
                            {activity.time}
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
