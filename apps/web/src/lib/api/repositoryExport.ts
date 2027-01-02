import { ApiCallError, apiCall } from "./client";
import { safeRepositoryUrl } from "./repository-url";
import { MutationDeliveryUncertainError } from "./base-url";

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
  readonly repositoryUrl: string;
  constructor(repositoryUrl: string, message: string) {
    super(message);
    this.repositoryUrl = repositoryUrl;
  }
}

export class RepositoryExportUncertainError extends Error {}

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
      if ([502, 503, 504].includes(error.status) && !/Token storage is not configured/i.test(error.message)) {
        throw new RepositoryExportUncertainError("Repository creation could not be confirmed. Check your provider account before attempting another export.");
      }
    }
    if (error instanceof MutationDeliveryUncertainError) {
      throw new RepositoryExportUncertainError("The connection ended before repository creation could be confirmed. Check your provider account before creating another repository.");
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
