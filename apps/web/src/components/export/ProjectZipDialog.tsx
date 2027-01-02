"use client";

import React, { useEffect, useId, useRef, useState } from "react";

import { Button } from "@/components/foundation/Button";
import { useProjects } from "@/context/ProjectsContext";
import { downloadProjectWordArchive } from "@/lib/document-download";
import { downloadMarkdownZip } from "@/lib/markdownZip";
import { projectsAPI } from "@/lib/projects";

import styles from "./ProjectZipDialog.module.css";

export function ProjectZipDialog({ onClose }: { onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const { projects, isLoaded } = useProjects();
  const [projectId, setProjectId] = useState("");
  const [format, setFormat] = useState<"docx" | "markdown">("markdown");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const project = projects.find(({ id }) => id === projectId);

  useEffect(() => {
    if (dialog.current && !dialog.current.open) dialog.current.showModal();
  }, []);

  const close = () => {
    dialog.current?.close();
    onClose();
  };

  const submit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!project || busy) return;
    setBusy(true);
    setError("");
    try {
      if (format === "docx") {
        await downloadProjectWordArchive(project.id, project.name, dialog.current ?? undefined);
        close();
        return;
      }
      const documents = await projectsAPI.getProjectDocuments(project.id, {
        skipCache: true,
      });
      const ready = documents.filter(({ isActive, content }) => isActive !== false && content.trim());
      if (!ready.length) {
        setError("No generated documents are ready in this project yet.");
        return;
      }
      await downloadMarkdownZip(project.name, ready, dialog.current ?? undefined);
      close();
    } catch {
      setError("Could not download the project. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <dialog
      ref={dialog}
      className={styles.dialog}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      onCancel={(event) => {
        event.preventDefault();
        if (!busy) close();
      }}
    >
      <form className={styles.form} onSubmit={(event) => void submit(event)}>
        <div>
          <h2 id={titleId}>Download project documents</h2>
          <p id={descriptionId}>Choose a project to download its ready documents in a single ZIP.</p>
        </div>
        {projects.length > 0 ? (
          <label className={styles.field}>
            Project
            <select
              autoFocus
              value={projectId}
              disabled={busy}
              onChange={(event) => {
                setError("");
                setProjectId(event.target.value);
              }}
            >
              <option value="">Choose a project</option>
              {projects.map(({ id, name }) => (
                <option key={id} value={id}>{name}</option>
              ))}
            </select>
          </label>
        ) : (
          <p role="status">{isLoaded ? "No projects available." : "Loading projects…"}</p>
        )}
        <label className={styles.field}>Format
          <select value={format} disabled={busy} onChange={event => setFormat(event.target.value === "markdown" ? "markdown" : "docx")}>
            <option value="markdown">Markdown documents (.md)</option>
            <option value="docx">Word documents (.docx)</option>
          </select>
        </label>
        {error && <p className={styles.error} role="alert">{error}</p>}
        <div className={styles.actions}>
          <Button type="button" variant="ghost" onClick={close} disabled={busy}>Cancel</Button>
          <Button type="submit" disabled={!project || busy}>
            {busy ? "Preparing ZIP…" : "Download ZIP"}
          </Button>
        </div>
      </form>
    </dialog>
  );
}
