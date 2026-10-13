import { apiCall } from "./client";

export type RepositoryProvider = "github" | "gitlab";

export interface RepositoryExportResult {
  provider: RepositoryProvider;
  repositoryName: string;
  repositoryUrl: string;
  fullName: string;
  filesCreated: number;
}

export async function exportProjectToRepository(
  projectId: string,
  input: {
    provider: RepositoryProvider;
    accessToken: string;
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
