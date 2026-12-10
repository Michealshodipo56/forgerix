"use client";

import { Share2 } from "lucide-react";
import { useEffect, useState } from "react";

import { Modal } from "@/components/feedback/Modal";
import { Button } from "@/components/foundation/Button";
import {
  canShareProjectFile,
  combineProjectDocuments,
  createMarkdownZip,
  projectTextFilename,
  projectZipFilename,
  shareProjectArchive,
  shareProjectFile,
  shareProjectMessage,
} from "@/lib/markdownZip";
import { projectsAPI } from "@/lib/projects";

import styles from "./ShareProjectDialog.module.css";

type SharePayload = {
  projectId: string;
  text: string;
  file: Blob;
  zip: Blob | null;
  count: number;
};

export function ShareProjectDialog({ projectId, projectName, onClose }: {
  projectId: string;
  projectName: string;
  onClose: () => void;
}) {
  const [payload, setPayload] = useState<SharePayload | null>(null);
  const [preparing, setPreparing] = useState(true);
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState("");
  const ready = payload?.projectId === projectId ? payload : null;
  const textFilename = projectTextFilename(projectName);
  const zipFilename = projectZipFilename(projectName);

  useEffect(() => {
    let active = true;
    setPreparing(true);
    setError("");
    setPayload(null);
    void (async () => {
      try {
        const documents = await projectsAPI.getProjectDocuments(projectId, { skipCache: true });
        const current = documents.filter(({ isActive, content }) => isActive !== false && content.trim());
        const text = combineProjectDocuments(current);
        const file = new Blob([text], { type: "text/plain" });
        // ZIP is optional: Chromium may reject it even when canShare says yes.
        const zip = await createMarkdownZip(current).catch((): null => null);
        if (active) setPayload({ projectId, text, file, zip, count: current.length });
      } catch (problem) {
        if (active) setError(problem instanceof Error ? problem.message : "Could not prepare project documents.");
      } finally {
        if (active) setPreparing(false);
      }
    })();
    return () => { active = false; };
  }, [projectId]);

  const fileSupported = Boolean(ready && canShareProjectFile(ready.file, textFilename));
  const zipSupported = Boolean(ready?.zip && canShareProjectFile(ready.zip, zipFilename));
  const nativeSupported = typeof navigator !== "undefined" && typeof navigator.share === "function";

  const share = async (format: "file" | "zip" | "message") => {
    if (!ready || sharing) return;
    setSharing(true);
    setError("");
    // All content is prepared already; share starts within this fresh click.
    const outcome = format === "zip" && ready.zip
      ? await shareProjectArchive(ready.zip, zipFilename)
      : format === "message"
        ? await shareProjectMessage(projectName, ready.text)
        : await shareProjectFile(ready.file, textFilename);
    setSharing(false);
    if (outcome === "shared") onClose();
    if (outcome === "unavailable") {
      setError(format === "zip"
        ? "Your browser blocked ZIP sharing. Choose Share documents to send all content in one text file."
        : format === "file"
          ? "This browser could not share the attachment. Try Share as message or open this project in the main browser on your phone."
          : "This browser could not open the share menu. Open this project in the main browser on your phone.");
    }
  };

  return (
    <Modal
      isOpen
      onClose={() => { if (!sharing) onClose(); }}
      title="Share project documents"
      description="Send all ready documents directly through a compatible app on your device. Nothing is downloaded or published."
    >
      <div className={styles.content}>
        {preparing && <p role="status">Preparing project documents…</p>}
        {ready && <p>{ready.count} {ready.count === 1 ? "document" : "documents"} · one text attachment containing all Markdown</p>}
        {ready && !nativeSupported && <p role="status">Direct sharing is unavailable in this browser. Open this project in the main browser on your phone.</p>}
        {ready && nativeSupported && !fileSupported && <p role="status">File sharing is unavailable in this browser. You can try sending the content as a message instead.</p>}
        {error && <p role="alert">{error}</p>}
        <div className={styles.actions}>
          {zipSupported && <Button type="button" variant="ghost" disabled={sharing} onClick={() => void share("zip")}>Share ZIP</Button>}
          {nativeSupported && <Button type="button" variant="ghost" disabled={!ready || sharing} onClick={() => void share("message")}>Share as message</Button>}
          <Button type="button" disabled={!fileSupported || sharing} onClick={() => void share("file")}>
            <Share2 size={15} /> {sharing ? "Opening share options…" : "Share documents"}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
