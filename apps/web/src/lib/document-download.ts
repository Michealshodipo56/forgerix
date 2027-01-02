import { getApiBaseUrl } from "./api/base-url";
import { getBearerToken } from "./api/client";
import { downloadProjectArchive } from "./markdownZip";

export type DocumentFileFormat = "pdf" | "docx" | "markdown";
const contentTypes: Record<DocumentFileFormat,string> = { pdf: "application/pdf", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", markdown: "text/markdown" };
export function documentFilename(title: string, format: DocumentFileFormat): string {
  const base = title.replace(/[^a-z0-9]+/gi, "-").replace(/^-+|-+$/g, "").slice(0, 100) || "document";
  return `${base}.${format === "markdown" ? "md" : format}`;
}
/** Read the saved, account-scoped document and convert it deterministically on
 * the server. Never ask the AI to regenerate the text or duplicate an export. */
export async function downloadSavedDocument(id: string, title: string, format: DocumentFileFormat = "markdown", container?: HTMLElement): Promise<void> {
  const token = await getBearerToken();
  if (!token) throw new Error("Please sign in to download this document.");
  const response = await fetch(`${getApiBaseUrl()}/documents/${encodeURIComponent(id)}/download?format=${format}`, { method: "GET", credentials: "include", headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!response.ok) {
    const error = (await response.json().catch(() => ({}))) as { error?: string };
    throw new Error(error.error || `Document download failed (${response.status}).`);
  }
  if (!response.headers.get("Content-Type")?.startsWith(contentTypes[format])) throw new Error("The server did not return the requested document file.");
  const blob = await response.blob();
  if (!blob.size) throw new Error("The document file is empty.");
  downloadProjectArchive(blob, documentFilename(title, format), container);
}

export async function downloadProjectWordArchive(projectId: string, title: string, container?: HTMLElement): Promise<void> {
  const token = await getBearerToken();
  if (!token) throw new Error("Please sign in to download documents.");
  const response = await fetch(`${getApiBaseUrl()}/projects/${encodeURIComponent(projectId)}/documents/word-archive`, { credentials: "include", headers: { Authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!response.ok || !response.headers.get("Content-Type")?.startsWith("application/zip")) throw new Error("Could not download Word documents.");
  const blob = await response.blob();
  if (!blob.size) throw new Error("The document archive is empty.");
  downloadProjectArchive(blob, documentFilename(title, "docx").replace(/\.docx$/, "-word-documents.zip"), container);
}
