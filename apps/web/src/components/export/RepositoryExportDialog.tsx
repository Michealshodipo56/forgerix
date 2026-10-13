"use client";

import { Check, ExternalLink, Eye, EyeOff, Github, Gitlab, Loader2, Lock, Unlock } from "lucide-react";
import { useEffect, useState } from "react";

import { Modal } from "@/components/feedback/Modal";
import { useToast } from "@/components/feedback/Toast";
import {
  exportProjectToRepository,
  type RepositoryExportResult,
  type RepositoryProvider,
} from "@/lib/api/repositoryExport";

import styles from "./RepositoryExportDialog.module.css";

function defaultRepositoryName(value: string) {
  return value
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/[-_.]{2,}/g, "-")
    .replace(/^[-_.]+|[-_.]+$/g, "")
    .slice(0, 100) || "promptforge-project";
}

interface Props {
  isOpen: boolean;
  onClose: () => void;
  projectId: string;
  projectName: string;
}

export function RepositoryExportDialog({ isOpen, onClose, projectId, projectName }: Props) {
  const { toast } = useToast();
  const [provider, setProvider] = useState<RepositoryProvider>("github");
  const [repositoryName, setRepositoryName] = useState(defaultRepositoryName(projectName));
  const [visibility, setVisibility] = useState<"private" | "public">("private");
  const [accessToken, setAccessToken] = useState("");
  const [showToken, setShowToken] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<RepositoryExportResult | null>(null);

  useEffect(() => {
    if (isOpen) {
      setRepositoryName(defaultRepositoryName(projectName));
      setAccessToken("");
      setResult(null);
      setShowToken(false);
    }
  }, [isOpen, projectName]);

  const close = () => {
    if (submitting) return;
    setAccessToken("");
    onClose();
  };

  const submit = async () => {
    if (!repositoryName.trim() || !accessToken.trim()) {
      toast({ title: "Enter a repository name and access token.", variant: "error" });
      return;
    }
    setSubmitting(true);
    try {
      const exported = await exportProjectToRepository(projectId, {
        provider,
        repositoryName,
        accessToken: accessToken.trim(),
        visibility,
      });
      setResult(exported);
      setAccessToken("");
      toast({ title: `Repository created on ${provider === "github" ? "GitHub" : "GitLab"}.`, variant: "success" });
    } catch (error) {
      toast({ title: error instanceof Error ? error.message : "Repository export failed.", variant: "error" });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={close}
      title="Export to a repository"
      description="Create a new repository containing the project README and generated documents."
    >
      <div className={styles.content}>
        {result ? (
          <div className={styles.success}>
            <span className={styles.successIcon}><Check size={24} /></span>
            <h3>Repository created</h3>
            <p>{result.filesCreated} files were exported to <strong>{result.fullName}</strong>.</p>
            <a href={result.repositoryUrl} target="_blank" rel="noreferrer" className={styles.primaryButton}>
              Open repository <ExternalLink size={15} />
            </a>
            <button type="button" className={styles.secondaryButton} onClick={close}>Done</button>
          </div>
        ) : (
          <>
            <fieldset className={styles.fieldset} disabled={submitting}>
              <legend>Platform</legend>
              <div className={styles.providers}>
                <button type="button" className={provider === "github" ? styles.providerActive : styles.provider} onClick={() => setProvider("github")}>
                  <Github size={20} /> GitHub
                </button>
                <button type="button" className={provider === "gitlab" ? styles.providerActive : styles.provider} onClick={() => setProvider("gitlab")}>
                  <Gitlab size={20} /> GitLab
                </button>
              </div>
            </fieldset>

            <label className={styles.label} htmlFor="repository-name">Repository name</label>
            <input id="repository-name" className={styles.input} value={repositoryName} onChange={(event) => setRepositoryName(defaultRepositoryName(event.target.value))} disabled={submitting} autoComplete="off" />

            <fieldset className={styles.fieldset} disabled={submitting}>
              <legend>Visibility</legend>
              <div className={styles.visibilityOptions}>
                <label><input type="radio" checked={visibility === "private"} onChange={() => setVisibility("private")} /> <Lock size={15} /> Private</label>
                <label><input type="radio" checked={visibility === "public"} onChange={() => setVisibility("public")} /> <Unlock size={15} /> Public</label>
              </div>
            </fieldset>

            <label className={styles.label} htmlFor="repository-token">{provider === "github" ? "GitHub" : "GitLab"} access token</label>
            <div className={styles.tokenField}>
              <input id="repository-token" className={styles.input} type={showToken ? "text" : "password"} value={accessToken} onChange={(event) => setAccessToken(event.target.value)} disabled={submitting} autoComplete="off" placeholder={provider === "github" ? "github_pat_..." : "glpat-..."} />
              <button type="button" onClick={() => setShowToken((value) => !value)} aria-label={showToken ? "Hide token" : "Show token"}>{showToken ? <EyeOff size={17} /> : <Eye size={17} />}</button>
            </div>
            <p className={styles.help}>
              {provider === "github"
                ? "Use a token with repository administration and contents write access."
                : "Use a personal access token with the api scope."}
              {" "}The token is used once and is never saved.
            </p>

            <div className={styles.actions}>
              <button type="button" className={styles.secondaryButton} onClick={close} disabled={submitting}>Cancel</button>
              <button type="button" className={styles.primaryButton} onClick={() => void submit()} disabled={submitting || !accessToken.trim() || !repositoryName.trim()}>
                {submitting ? <><Loader2 size={16} className={styles.spin} /> Creating repository…</> : "Create repository"}
              </button>
            </div>
          </>
        )}
      </div>
    </Modal>
  );
}
