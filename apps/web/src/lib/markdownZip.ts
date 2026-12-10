export interface MarkdownZipDocument {
  title: string;
  content: string;
}

function safeBasename(value: string, fallback: string): string {
  const printable = Array.from(value.normalize("NFKC"), (character) => {
    const code = character.charCodeAt(0);
    return code < 32 || code === 127 ? "-" : character;
  }).join("");
  const cleaned = printable
    .replace(/[<>:"/\\|?*]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/^[ .]+|[ .]+$/g, "")
    .slice(0, 96)
    .replace(/[ .]+$/g, "");

  if (!cleaned) return fallback;
  return /^(?:con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(cleaned)
    ? `_${cleaned}`
    : cleaned;
}

export async function createMarkdownZip(
  documents: readonly MarkdownZipDocument[],
): Promise<Blob> {
  const entries = documents.filter(({ content }) => Boolean(content.trim()));
  if (entries.length === 0) throw new Error("No generated documents are ready yet.");

  const { default: JSZip } = await import("jszip");
  const archive = new JSZip();
  const used = new Set<string>();

  entries.forEach(({ title, content }, index) => {
    const base = safeBasename(title.replace(/\.md$/i, ""), `Document ${index + 1}`);
    let name = `${base}.md`;
    let suffix = 2;
    while (used.has(name.toLowerCase())) {
      name = `${base} (${suffix++}).md`;
    }
    used.add(name.toLowerCase());
    archive.file(name, content);
  });

  return archive.generateAsync({ type: "blob", compression: "DEFLATE" });
}

export function projectZipFilename(title: string): string {
  return `${safeBasename(title, "Project")}-documents.zip`;
}

export function downloadProjectArchive(
  archive: Blob,
  filename: string,
  container: HTMLElement = document.body,
): void {
  const url = URL.createObjectURL(archive);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  container.appendChild(anchor);
  try {
    anchor.click();
  } finally {
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
}

export function projectTextFilename(title: string): string {
  return `${safeBasename(title, "Project")}-documents.txt`;
}

export function combineProjectDocuments(documents: readonly MarkdownZipDocument[]): string {
  const ready = documents.filter(({ content }) => Boolean(content.trim()));
  if (!ready.length) throw new Error("No generated documents are ready yet.");
  return ready.map(({ title, content }) => `# ${title}\n\n${content}`).join("\n\n---\n\n");
}

type ShareOutcome = "shared" | "cancelled" | "unavailable";
type ShareTarget = Pick<Navigator, "canShare" | "share">;

export function canShareProjectFile(
  blob: Blob,
  filename: string,
  target: ShareTarget = navigator,
): boolean {
  if (typeof target.share !== "function" || typeof target.canShare !== "function" || typeof File === "undefined") return false;
  try {
    return target.canShare({ files: [new File([blob], filename, { type: blob.type })] });
  } catch {
    return false;
  }
}

export async function shareProjectFile(
  blob: Blob,
  filename: string,
  target: ShareTarget = navigator,
): Promise<ShareOutcome> {
  if (!canShareProjectFile(blob, filename, target)) return "unavailable";
  try {
    // Invoke native sharing synchronously within the user's click.
    await target.share({ files: [new File([blob], filename, { type: blob.type })] });
    return "shared";
  } catch (error) {
    return error instanceof Error && error.name === "AbortError" ? "cancelled" : "unavailable";
  }
}

export function shareProjectArchive(
  archive: Blob,
  filename: string,
  target: ShareTarget = navigator,
): Promise<ShareOutcome> {
  return shareProjectFile(archive, filename, target);
}

export async function shareProjectMessage(
  title: string,
  text: string,
  target: ShareTarget = navigator,
): Promise<ShareOutcome> {
  if (typeof target.share !== "function") return "unavailable";
  try {
    const data = { title, text };
    if (typeof target.canShare === "function" && !target.canShare(data)) return "unavailable";
    await target.share(data);
    return "shared";
  } catch (error) {
    return error instanceof Error && error.name === "AbortError" ? "cancelled" : "unavailable";
  }
}

export function projectIdFromDownloadPath(pathname: string): string | null {
  const match = /^\\/dashboard\\/projects\\/([^/]+)\\/?$/.exec(pathname);
  return match && match[1] !== "new" ? match[1] : null;
}

export async function downloadMarkdownZip(
  title: string,
  documents: readonly MarkdownZipDocument[],
  container: HTMLElement = document.body,
): Promise<void> {
  const archive = await createMarkdownZip(documents);
  downloadProjectArchive(archive, projectZipFilename(title), container);
}
