import React from "react";
import { ArrowDown, Check, FileText, GitBranch, Layers3 } from "lucide-react";
import styles from "./layout.module.css";

const documents = [
  {
    number: "01",
    icon: FileText,
    title: "Product requirements",
    file: "PRD.md",
  },
  {
    number: "02",
    icon: GitBranch,
    title: "System architecture",
    file: "ARCHITECTURE.md",
  },
  {
    number: "03",
    icon: Layers3,
    title: "Implementation roadmap",
    file: "ROADMAP.md",
  },
];

export default function AuthLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div data-auth className={styles.shell}>
      <div className={styles.card}>
        <div className={styles.left}>{children}</div>
        <aside
          className={styles.right}
          aria-label="From idea to engineering blueprint"
        >
          <div className={styles.illustration}>
            <div className={styles.panelTop}>
              <span>THE FORGE / 01</span>
              <span>IDEA → BLUEPRINT</span>
            </div>
            <div className={styles.artwork}>
              <div className={styles.flow}>
                <div className={styles.flowLabel}>
                  <span>EXAMPLE WORKSPACE</span>
                  <span className={styles.status}>
                    <i /> BLUEPRINT
                  </span>
                </div>
                <div className={styles.brief}>
                  <span className={styles.step}>INPUT / PROJECT BRIEF</span>
                  <strong>Build a collaborative project dashboard.</strong>
                  <p>Teams, shared tasks and real-time progress.</p>
                </div>
                <div className={styles.connector} aria-hidden="true">
                  <span />
                  <div>
                    <ArrowDown size={14} />
                  </div>
                  <span />
                </div>
                <div className={styles.documents}>
                  <div className={styles.documentTop}>
                    <span className={styles.step}>
                      OUTPUT / PROJECT BLUEPRINT
                    </span>
                    <span className={styles.ready}>
                      <Check size={13} /> 03 files
                    </span>
                  </div>
                  {documents.map(({ number, icon: Icon, title, file }) => (
                    <div key={number} className={styles.documentRow}>
                      <div className={styles.documentIcon}>
                        <Icon size={19} strokeWidth={1.7} />
                      </div>
                      <div className={styles.documentText}>
                        <strong>{title}</strong>
                        <span>{file}</span>
                      </div>
                      <span className={styles.number}>{number}</span>
                    </div>
                  ))}
                  <div className={styles.documentBottom}>
                    <span>Structured. Connected. Ready to build.</span>
                    <span aria-hidden="true">✦</span>
                  </div>
                </div>
              </div>
            </div>
            <div className={styles.panelCopy}>
              <span className={styles.eyebrow}>
                WHERE IDEAS MEET ENGINEERING
              </span>
              <h2>
                Start with an idea.
                <br />
                <em>Leave with a plan.</em>
              </h2>
              <p>
                Turn a project brief into connected requirements, architecture,
                and implementation guidance, all in one workspace.
              </p>
            </div>
            <div className={styles.panelFooter}>
              <span>THE FORGE / ENGINEERING IN CONTEXT</span>
              <span aria-hidden="true">✦</span>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
