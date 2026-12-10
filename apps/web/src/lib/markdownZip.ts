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

export async function shareProjectArchive(
  archive: Blob,
  filename: string,
  target: Pick<Navigator, "canShare" | "share"> = navigator,
): Promise<"shared" | "cancelled" | "unavailable"> {
  if (typeof target.share !== "function" || typeof target.canShare !== "function" || typeof File === "undefined") {
    return "unavailable";
  }
  const data = { files: [new File([archive], filename, { type: "application/zip" })] };
  try {
    if (!target.canShare(data)) return "unavailable";
    // Call share before an await so the picker receives the user's click activation.
    await target.share(data);
    return "shared";
  } catch (error) {
    return error instanceof Error && error.name === "AbortError" ? "cancelled" : "unavailable";
  }
}

export async function downloadMarkdownZip(
  title: string,
  documents: readonly MarkdownZipDocument[],
  container: HTMLElement = document.body,
): Promise<void> {
  const archive = await createMarkdownZip(documents);
  downloadProjectArchive(archive, projectZipFilename(title), container);
}
