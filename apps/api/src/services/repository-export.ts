export type RepositoryProvider = "github" | "gitlab";

export interface RepositoryFile {
  path: string;
  content: string;
}

interface ExportDocument {
  title: string;
  documentType: string;
  content: string;
  version: number;
}

interface ExportProject {
  id: string;
  title: string;
  description: string;
}

export interface RepositoryExportResult {
  provider: RepositoryProvider;
  repositoryName: string;
  repositoryUrl: string;
  fullName: string;
  filesCreated: number;
}

export class RepositoryProviderError extends Error {
  constructor(
    message: string,
    public readonly statusCode = 502,
    public readonly repositoryUrl?: string,
  ) {
    super(message);
    this.name = "RepositoryProviderError";
  }
}

export function sanitizeRepositoryName(value: string): string {
  const sanitized = value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^a-zA-Z0-9._-]/g, "-")
    .replace(/[-_.]{2,}/g, "-")
    .replace(/^[-_.]+|[-_.]+$/g, "")
    .slice(0, 100);
  return sanitized || "promptforge-project";
}

function safeDocumentName(value: string, index: number): string {
  const slug = sanitizeRepositoryName(value).toLowerCase();
  return `${String(index + 1).padStart(2, "0")}-${slug}.md`;
}

export function buildRepositoryFiles(
  project: ExportProject,
  docs: ExportDocument[],
): RepositoryFile[] {
  const documentLinks = docs.length
    ? docs
        .map(
          (doc, index) =>
            `- [${doc.title}](docs/${safeDocumentName(doc.title, index)})`,
        )
        .join("\n")
    : "_No generated documents were available when this repository was exported._";

  const readme = `# ${project.title}\n\n${project.description}\n\n## Generated documents\n\n${documentLinks}\n\n---\n\nExported from PromptForge.\n`;
  const files: RepositoryFile[] = [
    { path: "README.md", content: readme },
    ...docs.map((doc, index) => ({
      path: `docs/${safeDocumentName(doc.title, index)}`,
      content: `# ${doc.title}\n\n${doc.content}\n`,
    })),
    {
      path: "promptforge.json",
      content: `${JSON.stringify(
        {
          projectId: project.id,
          title: project.title,
          exportedAt: new Date().toISOString(),
          documents: docs.map((doc) => ({
            title: doc.title,
            type: doc.documentType,
            version: doc.version,
          })),
        },
        null,
        2,
      )}\n`,
    },
  ];
  return files;
}

function friendlyProviderError(provider: RepositoryProvider, status: number) {
  const name = provider === "github" ? "GitHub" : "GitLab";
  if (status === 401) return `The ${name} token is invalid or expired.`;
  if (status === 403) return "The token does not have permission to create repositories and write files.";
  if (status === 422 || status === 400) return "That repository name is unavailable or the provider rejected it. Choose a different name and confirm access.";
  if (status === 429) return `${name} is temporarily rate-limiting repository requests. Try again later.`;
  // Never forward arbitrary provider detail, which can contain credentials or private data.
  return `${name} could not create the repository. Try again later.`;
}

const repositoryRequestLimit = () => ({ signal: AbortSignal.timeout(30_000), redirect: "error" as const });

function safeProviderRepositoryUrl(provider: RepositoryProvider, value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.hostname !== `${provider}.com` || url.username || url.password || url.port || url.search || url.hash || url.pathname.split("/").filter(Boolean).length < 2) return null;
    return url.href;
  } catch { return null; }
}

function unconfirmedRepository(): RepositoryProviderError {
  return new RepositoryProviderError("Repository creation could not be confirmed. Check your provider account before attempting another export.");
}

async function createRepository(provider: RepositoryProvider, request: () => Promise<Response>): Promise<Record<string, unknown>> {
  let response: Response;
  try { response = await request(); } catch { throw unconfirmedRepository(); }
  if (!response.ok) {
    if (response.status >= 500) throw unconfirmedRepository();
    throw new RepositoryProviderError(friendlyProviderError(provider, response.status), response.status);
  }
  try {
    const data: unknown = await response.json();
    if (!data || typeof data !== "object" || Array.isArray(data)) throw unconfirmedRepository();
    return data as Record<string, unknown>;
  } catch { throw unconfirmedRepository(); }
}

async function githubExport(
  token: string,
  name: string,
  description: string,
  visibility: "private" | "public",
  files: RepositoryFile[],
): Promise<RepositoryExportResult> {
  const headers = {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    "User-Agent": "PromptForge",
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const repo = await createRepository("github", () => fetch("https://api.github.com/user/repos", {
    method: "POST",
    headers,
    ...repositoryRequestLimit(),
    body: JSON.stringify({ name, description: description.slice(0, 350), private: visibility === "private" }),
  }));
  const repositoryUrl = safeProviderRepositoryUrl("github", repo.html_url);
  const fullName = repo.full_name;
  if (!repositoryUrl || typeof fullName !== "string" || !/^[a-zA-Z0-9-]+\/[a-zA-Z0-9._-]+$/.test(fullName) ||
      new URL(repositoryUrl).pathname.replace(/\/$/, "").toLowerCase() !== `/${fullName}`.toLowerCase() ||
      fullName.split("/")[1].toLowerCase() !== name.toLowerCase()) {
    throw unconfirmedRepository();
  }
  if (visibility === "private" && repo.private !== true) {
    throw new RepositoryProviderError("GitHub did not confirm private visibility. No project files were uploaded; check the repository settings.", 502, repositoryUrl);
  }
  try {
    for (const file of files) {
      const encodedPath = file.path.split("/").map(encodeURIComponent).join("/");
      const upload = await fetch(`https://api.github.com/repos/${fullName}/contents/${encodedPath}`, {
        method: "PUT",
        headers,
        ...repositoryRequestLimit(),
        body: JSON.stringify({
          message: `Add ${file.path} from PromptForge`,
          content: Buffer.from(file.content, "utf8").toString("base64"),
        }),
      });
      if (!upload.ok) throw new Error("Repository file upload rejected");
    }
  } catch (error) {
    throw new RepositoryProviderError(
      `The repository was created, but its files could not all be uploaded. Open it to finish setup.`,
      502,
      repositoryUrl,
    );
  }
  return { provider: "github", repositoryName: name, repositoryUrl, fullName, filesCreated: files.length };
}

async function gitlabExport(
  token: string,
  name: string,
  description: string,
  visibility: "private" | "public",
  files: RepositoryFile[],
): Promise<RepositoryExportResult> {
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const repo = await createRepository("gitlab", () => fetch("https://gitlab.com/api/v4/projects", {
    method: "POST",
    headers,
    ...repositoryRequestLimit(),
    body: JSON.stringify({ name, path: name, description, visibility, initialize_with_readme: true }),
  }));
  const repositoryUrl = safeProviderRepositoryUrl("gitlab", repo.web_url);
  const fullName = repo.path_with_namespace;
  const repoId = repo.id;
  if (!repositoryUrl || typeof fullName !== "string" || typeof repoId !== "number" || !Number.isSafeInteger(repoId) || repoId < 1 ||
      new URL(repositoryUrl).pathname.replace(/\/$/, "") !== `/${fullName}` || fullName.split("/").pop() !== name) {
    throw unconfirmedRepository();
  }
  if (visibility === "private" && repo.visibility !== "private") {
    throw new RepositoryProviderError("GitLab did not confirm private visibility. No project files were uploaded; check the repository settings.", 502, repositoryUrl);
  }
  try {
    const actions = files.map((file) => ({
      action: file.path === "README.md" ? "update" : "create",
      file_path: file.path,
      content: file.content,
    }));
    const upload = await fetch(`https://gitlab.com/api/v4/projects/${repoId}/repository/commits`, {
      method: "POST",
      headers,
      ...repositoryRequestLimit(),
      body: JSON.stringify({ branch: typeof repo.default_branch === "string" && repo.default_branch ? repo.default_branch : "main", commit_message: "Export project from PromptForge", actions }),
    });
    if (!upload.ok) throw new Error("Repository file upload rejected");
  } catch (error) {
    throw new RepositoryProviderError(
      `The repository was created, but its files could not all be uploaded. Open it to finish setup.`,
      502,
      repositoryUrl,
    );
  }
  return { provider: "gitlab", repositoryName: name, repositoryUrl, fullName, filesCreated: files.length };
}

export async function exportToRepository(input: {
  provider: RepositoryProvider;
  accessToken: string;
  repositoryName: string;
  description: string;
  visibility: "private" | "public";
  files: RepositoryFile[];
}): Promise<RepositoryExportResult> {
  return input.provider === "github"
    ? githubExport(input.accessToken, input.repositoryName, input.description, input.visibility, input.files)
    : gitlabExport(input.accessToken, input.repositoryName, input.description, input.visibility, input.files);
}
