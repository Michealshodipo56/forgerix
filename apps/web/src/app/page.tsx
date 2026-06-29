"use client";

import { MAX_PROJECTS_FREE_TIER } from "@promptforge/shared";

import { useTheme } from "@/components/providers/ThemeProvider";

export default function Home() {
  const { theme, setTheme } = useTheme();

  return (
    <main
      style={{
        padding: "var(--spacing-8)",
        maxWidth: "800px",
        margin: "0 auto",
      }}
    >
      <h1
        className="display-m"
        style={{
          color: "var(--primary-500)",
          marginBottom: "var(--spacing-4)",
        }}
      >
        PromptForge
      </h1>
      <p
        className="body-large"
        style={{
          color: "var(--text-secondary)",
          marginBottom: "var(--spacing-6)",
        }}
      >
        The AI-powered project blueprint generator
      </p>

      <div
        style={{
          padding: "var(--spacing-6)",
          backgroundColor: "var(--bg-surface)",
          borderRadius: "var(--radius-lg)",
          boxShadow: "var(--shadow-md)",
          border: "1px solid var(--border-subtle)",
          marginBottom: "var(--spacing-6)",
        }}
      >
        <p className="body" style={{ marginBottom: "var(--spacing-4)" }}>
          Free tier allows up to <strong>{MAX_PROJECTS_FREE_TIER}</strong>{" "}
          projects.
        </p>

        <div
          style={{
            display: "flex",
            gap: "var(--spacing-4)",
            alignItems: "center",
          }}
        >
          <span className="label">Theme Options:</span>
          <button
            onClick={() => setTheme("light")}
            style={{
              padding: "var(--spacing-2) var(--spacing-4)",
              background: "var(--neutral-200)",
              borderRadius: "var(--radius-md)",
              color: "var(--text-primary)",
            }}
          >
            Light
          </button>
          <button
            onClick={() => setTheme("dark")}
            style={{
              padding: "var(--spacing-2) var(--spacing-4)",
              background: "var(--neutral-800)",
              borderRadius: "var(--radius-md)",
              color: "var(--neutral-0)",
            }}
          >
            Dark
          </button>
          <button
            onClick={() => setTheme("system")}
            style={{
              padding: "var(--spacing-2) var(--spacing-4)",
              background: "var(--primary-500)",
              borderRadius: "var(--radius-md)",
              color: "white",
            }}
          >
            System ({theme})
          </button>
        </div>
      </div>
    </main>
  );
}
