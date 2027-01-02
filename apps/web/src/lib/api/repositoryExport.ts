import { ApiCallError, apiCall } from "./client";
import { safeRepositoryUrl } from "./repository-url";

export type RepositoryProvider = "github" | "gitlab";

export interface RepositoryExportResult {
  provider: RepositoryProvider;
  repositoryName: string;
  repositoryUrl: string;
  fullName: string;
  filesCreated: number;
  credentialSaved?: boolean;
}

export class RepositoryExportPartialError extends Error {
  constructor(readonly repositoryUrl: string, message: string) {
    super(message);
  }
}

export async function exportProjectToRepository(
  projectId: string,
  input: {
    provider: RepositoryProvider;
    accessToken?: string;
    rememberToken?: boolean;
    repositoryName: string;
    visibility: "private" | "public";
  },
): Promise<RepositoryExportResult> {
  try {
    const response = await apiCall<{ success: true; data: RepositoryExportResult }>(
      `/projects/${projectId}/export/repository`,
      { method: "POST", body: JSON.stringify(input) },
    );
    const repositoryUrl = safeRepositoryUrl(response.data.repositoryUrl, input.provider);
    if (!repositoryUrl) throw new Error("The provider returned an invalid repository link. Check your account before repeating the export.");
    return { ...response.data, repositoryUrl };
  } catch (error) {
    if (error instanceof ApiCallError) {
      const repositoryUrl = safeRepositoryUrl(error.repositoryUrl, input.provider);
      if (repositoryUrl) throw new RepositoryExportPartialError(repositoryUrl, error.message);
    }
    throw error;
  }
}

export async function getRepositoryCredentialStatus(provider: RepositoryProvider, signal?: AbortSignal) {
  const response = await apiCall<{ success: true; data: { available: boolean; saved: boolean } }>(
    `/repository-credentials/${provider}`, { signal, cache: "no-store" },
  );
  return response.data;
}

export async function forgetRepositoryCredential(provider: RepositoryProvider) {
  await apiCall<{ success: true }>(`/repository-credentials/${provider}`, { method: "DELETE" });
}

export async function forgetAllRepositoryCredentials() {
  await apiCall<{ success: true }>("/repository-credentials", { method: "DELETE" });
}
