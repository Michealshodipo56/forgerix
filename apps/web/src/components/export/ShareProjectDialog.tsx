"use client";

import { Download, Share2 } from "lucide-react";
import { useEffect, useState } from "react";

import { Modal } from "@/components/feedback/Modal";
import { Button } from "@/components/foundation/Button";
import { createMarkdownZip, downloadProjectArchive, projectZipFilename, shareProjectArchive } from "@/lib/markdownZip";
import { projectsAPI } from "@/lib/projects";

import styles from "./ShareProjectDialog.module.css";

export function ShareProjectDialog({ projectId, projectName, onClose }: {
  projectId: string;
  projectName: string;
  onClose: () => void;
}) {
  const [archive, setArchive] = useState<Blob | null>(null);
  const [count, setCount] = useState(0);
  const [preparing, setPreparing] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState("");
  const filename = projectZipFilename(projectName);

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const documents = await projectsAPI.getProjectDocuments(projectId, { skipCache: true });
        const ready = documents.filter(({ isActive, content }) => isActive !== false && content.trim());
        const zip = await createMarkdownZip(ready);
        if (active) {
          setArchive(zip);
          setCount(ready.length);
        }
      } catch (problem) {
        if (active) setError(problem instanceof Error ? problem.message : "Could not prepare the project ZIP.");
      } finally {
        if (active) setPreparing(false);
      }
    })();
    return () => { active = false; };
  }, [projectId]);

  const share = async () => {
    if (!archive || sharing) return;
    setSharing(true);
    setError("");
    const outcome = await shareProjectArchive(archive, filename);
    setSharing(false);
    if (outcome === "shared") onClose();
    if (outcome === "unavailable") {
      setError("This browser can’t share a ZIP directly. Download it, then attach it in WhatsApp, email, or another app.");
    }
  };

  return (
    <Modal
      isOpen
      onClose={() => { if (!sharing) onClose(); }}
      title="Share project documents"
      description="Send one ZIP with all generated documents using an app on your device."
    >
      <div className={styles.content}>
        {preparing && <p role="status">Preparing the project ZIP…</p>}
        {archive && <p>{filename} · {count} {count === 1 ? "document" : "documents"}</p>}
        {error && <p role="alert">{error}</p>}
        <div className={styles.actions}>
          <Button type="button" variant="ghost" disabled={!archive || sharing} onClick={() => {
            if (archive) downloadProjectArchive(archive, filename);
          }}>
            <Download size={15} /> Download ZIP
          </Button>
          <Button type="button" disabled={!archive || sharing} onClick={() => void share()}>
            <Share2 size={15} /> {sharing ? "Opening share options…" : "Share ZIP"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
