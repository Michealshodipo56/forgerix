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

async function readProviderError(response: Response): Promise<string> {
  const payload = (await response.json().catch(() => null)) as
    | { message?: string; error_description?: string; errors?: Array<{ message?: string }> }
    | null;
  return (
    payload?.error_description ||
    payload?.errors?.map((error) => error.message).filter(Boolean).join(", ") ||
    payload?.message ||
    response.statusText
  );
}

function friendlyProviderError(provider: RepositoryProvider, status: number, detail: string) {
  if (status === 401) return `The ${provider === "github" ? "GitHub" : "GitLab"} token is invalid or expired.`;
  if (status === 403) return `The token does not have permission to create repositories and write files.`;
  if (status === 422 || status === 400) return `That repository name is unavailable or the provider rejected it: ${detail}`;
  return `${provider === "github" ? "GitHub" : "GitLab"} could not create the repository: ${detail}`;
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
  const response = await fetch("https://api.github.com/user/repos", {
    method: "POST",
    headers,
    body: JSON.stringify({ name, description: description.slice(0, 350), private: visibility === "private" }),
  });
  if (!response.ok) {
    const detail = await readProviderError(response);
    throw new RepositoryProviderError(friendlyProviderError("github", response.status, detail), response.status);
  }
  const repo = (await response.json()) as { full_name: string; html_url: string };
  try {
    for (const file of files) {
      const encodedPath = file.path.split("/").map(encodeURIComponent).join("/");
      const upload = await fetch(`https://api.github.com/repos/${repo.full_name}/contents/${encodedPath}`, {
        method: "PUT",
        headers,
        body: JSON.stringify({
          message: `Add ${file.path} from PromptForge`,
          content: Buffer.from(file.content, "utf8").toString("base64"),
        }),
      });
      if (!upload.ok) throw new Error(await readProviderError(upload));
    }
  } catch (error) {
    throw new RepositoryProviderError(
      `The repository was created, but its files could not all be uploaded. Open it to finish setup.`,
      502,
      repo.html_url,
    );
  }
  return { provider: "github", repositoryName: name, repositoryUrl: repo.html_url, fullName: repo.full_name, filesCreated: files.length };
}

async function gitlabExport(
  token: string,
  name: string,
  description: string,
  visibility: "private" | "public",
  files: RepositoryFile[],
): Promise<RepositoryExportResult> {
  const headers = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const response = await fetch("https://gitlab.com/api/v4/projects", {
    method: "POST",
    headers,
    body: JSON.stringify({ name, path: name, description, visibility, initialize_with_readme: true }),
  });
  if (!response.ok) {
    const detail = await readProviderError(response);
    throw new RepositoryProviderError(friendlyProviderError("gitlab", response.status, detail), response.status);
  }
  const repo = (await response.json()) as { id: number; path_with_namespace: string; web_url: string; default_branch?: string };
  try {
    const actions = files.map((file) => ({
      action: file.path === "README.md" ? "update" : "create",
      file_path: file.path,
      content: file.content,
    }));
    const upload = await fetch(`https://gitlab.com/api/v4/projects/${repo.id}/repository/commits`, {
      method: "POST",
      headers,
      body: JSON.stringify({ branch: repo.default_branch || "main", commit_message: "Export project from PromptForge", actions }),
    });
    if (!upload.ok) throw new Error(await readProviderError(upload));
  } catch (error) {
    throw new RepositoryProviderError(
      `The repository was created, but its files could not all be uploaded. Open it to finish setup.`,
      502,
      repo.web_url,
    );
  }
  return { provider: "gitlab", repositoryName: name, repositoryUrl: repo.web_url, fullName: repo.path_with_namespace, filesCreated: files.length };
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
