"use client";

import { Plus, Trash2, Brain } from "lucide-react";
import { useState } from "react";

import { Card, CardHeader, CardTitle, CardContent } from "@/components/data-display/Card";
import { Button } from "@/components/foundation/Button";
import {
  projectsAPI,
  type Project,
  type ProjectMemory,
} from "@/lib/projects";

import styles from "./ProjectMemoryPanel.module.css";

interface ProjectMemoryPanelProps {
  project: Project;
  onMemoryChange: (memory: ProjectMemory) => void;
}

export function ProjectMemoryPanel({
  project,
  onMemoryChange,
}: ProjectMemoryPanelProps) {
  const [factText, setFactText] = useState("");
  const [constraintText, setConstraintText] = useState("");
  const [stackText, setStackText] = useState(
    (project.memory?.stack || []).join(", "),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const memory = project.memory || {
    schema: 1 as const,
    facts: [],
    constraints: [],
    stack: [],
    preferences: {},
  };

  const addFact = async () => {
    if (!factText.trim() || busy) return;
    setBusy(true);
    setError(null);
    try {
      const res = await projectsAPI.addMemoryFact(project.id, factText.trim());
      onMemoryChange(res.memory);
      setFactText("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to save fact");
    } finally {
      setBusy(false);
    }
  };

  const removeFact = async (factId: string) => {
    setBusy(true);
    setError(null);
    try {
      const res = await projectsAPI.deleteMemoryFact(project.id, factId);
      onMemoryChange(res.memory);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete fact");
    } finally {
      setBusy(false);
    }
  };

  const saveConstraintsAndStack = async () => {
    setBusy(true);
    setError(null);
    try {
      const constraints = constraintText
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      const stack = stackText
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean);
      const res = await projectsAPI.updateMemory(project.id, {
        ...memory,
        constraints: constraints.length
          ? [...memory.constraints, ...constraints]
          : memory.constraints,
        stack,
      });
      onMemoryChange(res.memory);
      setConstraintText("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update memory");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className={styles.card}>
      <CardHeader>
        <CardTitle className={styles.title}>
          <Brain size={18} />
          Project Memory
        </CardTitle>
      </CardHeader>
      <CardContent>
        <p className={styles.hint}>
          Facts and constraints survive across generations — agents must honor
          them (Ted-style continuity).
        </p>

        {error && <p className={styles.error}>{error}</p>}

        <label className={styles.label}>Remember a fact</label>
        <div className={styles.row}>
          <input
            className={styles.input}
            value={factText}
            onChange={(e) => setFactText(e.target.value)}
            placeholder='e.g. "We deploy via docker-compose on Fly.io"'
            onKeyDown={(e) => {
              if (e.key === "Enter") void addFact();
            }}
          />
          <Button onClick={() => void addFact()} disabled={busy || !factText.trim()}>
            <Plus size={16} />
            Add
          </Button>
        </div>

        {memory.facts.length > 0 && (
          <ul className={styles.factList}>
            {memory.facts.map((f) => (
              <li key={f.id} className={styles.factItem}>
                <span>{f.content}</span>
                <button
                  type="button"
                  className={styles.iconBtn}
                  onClick={() => void removeFact(f.id)}
                  aria-label="Delete fact"
                >
                  <Trash2 size={14} />
                </button>
              </li>
            ))}
          </ul>
        )}

        <label className={styles.label}>Stack (comma-separated)</label>
        <input
          className={styles.input}
          value={stackText}
          onChange={(e) => setStackText(e.target.value)}
          placeholder="Next.js, Fastify, Postgres, Stripe"
        />

        <label className={styles.label}>Add constraints (one per line)</label>
        <textarea
          className={styles.textarea}
          value={constraintText}
          onChange={(e) => setConstraintText(e.target.value)}
          placeholder={"No Redis\nMust support SSO\nShip MVP in 4 weeks"}
          rows={3}
        />

        {memory.constraints.length > 0 && (
          <ul className={styles.factList}>
            {memory.constraints.map((c) => (
              <li key={c} className={styles.factItem}>
                <span className={styles.constraintTag}>constraint</span>
                <span>{c}</span>
              </li>
            ))}
          </ul>
        )}

        <div className={styles.actions}>
          <Button
            variant="outline"
            onClick={() => void saveConstraintsAndStack()}
            disabled={busy}
          >
            Save stack & constraints
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
