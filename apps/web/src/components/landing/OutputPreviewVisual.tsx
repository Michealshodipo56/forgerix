"use client";

import styles from "./sections.module.css";

type OutputId = "prd" | "arch" | "db" | "api" | "cursor";

interface OutputPreviewVisualProps {
  id: OutputId;
}

export function OutputPreviewVisual({ id }: OutputPreviewVisualProps) {
  return (
    <div className={styles.previewBody} key={id}>
      {id === "prd" && <PrdPreview />}
      {id === "arch" && <ArchPreview />}
      {id === "db" && <DbPreview />}
      {id === "api" && <ApiPreview />}
      {id === "cursor" && <CursorPreview />}
    </div>
  );
}

function PrdPreview() {
  return (
    <div className={`${styles.previewVisual} ${styles.previewPrd}`}>
      <div className={styles.previewDocHero}>
        <span className={styles.previewDocTag}>Product Requirements</span>
        <h3 className={styles.previewDocTitle}>E-Commerce Platform MVP</h3>
        <p className={styles.previewDocMeta}>v1.2 · Updated 2h ago</p>
      </div>
      <div className={styles.previewDocSection}>
        <span className={styles.previewDocLabel}>Goals</span>
        <ul className={styles.previewDocList}>
          <li>Launch MVP in 6 weeks</li>
          <li>Support 10k concurrent users</li>
        </ul>
      </div>
      <div className={styles.previewDocSection}>
        <span className={styles.previewDocLabel}>User stories</span>
        <div className={styles.previewStoryGrid}>
          <div className={styles.previewStoryCard}>
            <span>As a buyer</span>
            <p>I can checkout with saved payment methods</p>
          </div>
          <div className={styles.previewStoryCard}>
            <span>As an admin</span>
            <p>I can manage catalog and inventory in one place</p>
          </div>
        </div>
      </div>
    </div>
  );
}

function ArchPreview() {
  return (
    <div className={`${styles.previewVisual} ${styles.previewArch}`}>
      <div className={styles.archDiagram}>
        <div className={styles.archNode}>
          <span className={styles.archNodeTitle}>Web</span>
          <span className={styles.archNodeSub}>Next.js</span>
        </div>
        <div className={styles.archConnector} aria-hidden />
        <div className={styles.archNode}>
          <span className={styles.archNodeTitle}>API</span>
          <span className={styles.archNodeSub}>Fastify</span>
        </div>
        <div className={styles.archConnectorDown} aria-hidden />
        <div className={styles.archRow}>
          <div className={styles.archNodeSmall}>
            <span className={styles.archNodeTitle}>Postgres</span>
            <span className={styles.archNodeSub}>Primary DB</span>
          </div>
          <div className={styles.archNodeSmall}>
            <span className={styles.archNodeTitle}>Redis</span>
            <span className={styles.archNodeSub}>Sessions</span>
          </div>
        </div>
      </div>
      <p className={styles.previewCaption}>
        Services, data flow, and deployment boundaries — ready for review.
      </p>
    </div>
  );
}

function DbPreview() {
  const tables = [
    { name: "users", cols: "id · email · name · created_at" },
    { name: "projects", cols: "id · user_id · title · status" },
    { name: "documents", cols: "id · project_id · type · content" },
    { name: "generations", cols: "id · status · agent · started_at" },
  ];

  return (
    <div className={`${styles.previewVisual} ${styles.previewDb}`}>
      <div className={styles.dbSchema}>
        {tables.map((table) => (
          <div key={table.name} className={styles.dbTable}>
            <div className={styles.dbTableHead}>
              <span className={styles.dbTableIcon} aria-hidden>
                ◫
              </span>
              {table.name}
            </div>
            <div className={styles.dbTableCols}>{table.cols}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

function ApiPreview() {
  const routes = [
    { method: "POST", path: "/api/v1/projects", tone: "post" as const },
    { method: "GET", path: "/api/v1/projects/:id", tone: "get" as const },
    { method: "POST", path: "/api/v1/generation/start", tone: "post" as const },
    { method: "GET", path: "/api/v1/documents/:id", tone: "get" as const },
  ];

  return (
    <div className={`${styles.previewVisual} ${styles.previewApi}`}>
      <div className={styles.apiList}>
        {routes.map((route) => (
          <div key={route.path} className={styles.apiRow}>
            <span
              className={`${styles.apiMethod} ${styles[`apiMethod${route.tone === "post" ? "Post" : "Get"}`]}`}
            >
              {route.method}
            </span>
            <code className={styles.apiPath}>{route.path}</code>
          </div>
        ))}
      </div>
      <div className={styles.apiFooter}>
        <span>OpenAPI 3.1</span>
        <span>Auth: Bearer JWT</span>
      </div>
    </div>
  );
}

function CursorPreview() {
  return (
    <div className={`${styles.previewVisual} ${styles.previewCursor}`}>
      <div className={styles.cursorEditor}>
        <div className={styles.cursorEditorBar}>
          <span />
          <span />
          <span />
          <span className={styles.cursorEditorFile}>cursor-prompt.md</span>
        </div>
        <div className={styles.cursorEditorBody}>
          <p>
            <span className={styles.cursorComment}># Task</span>
          </p>
          <p>
            Implement the Fastify auth module from the architecture doc.
          </p>
          <p>Use JWT + httpOnly cookies.</p>
          <p className={styles.cursorMuted}>
            Match conventions in <code>apps/api</code>.
          </p>
          <p>
            <span className={styles.cursorComment}># Acceptance</span>
          </p>
          <p>· Register, login, refresh, logout routes</p>
          <p>· OAuth callback handlers for Google + GitHub</p>
        </div>
      </div>
    </div>
  );
}
