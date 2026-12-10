import { apiCall } from "./client";

export type RepositoryProvider = "github" | "gitlab";

export interface RepositoryExportResult {
  provider: RepositoryProvider;
  repositoryName: string;
  repositoryUrl: string;
  fullName: string;
  filesCreated: number;
  credentialSaved?: boolean;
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
  const response = await apiCall<{ success: true; data: RepositoryExportResult }>(
    `/projects/${projectId}/export/repository`,
    { method: "POST", body: JSON.stringify(input) },
  );
  return response.data;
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
