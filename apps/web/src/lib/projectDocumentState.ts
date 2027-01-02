type ProjectDocumentLike = { projectId: string; isActive?: boolean };

/** Only real, current documents from this project count toward the library. */
export function deriveProjectDocuments<T extends ProjectDocumentLike>(
  projectId: string, documents: T[], loading: boolean, failed: boolean,
) {
  const active = documents.filter(doc => doc.projectId === projectId && doc.isActive !== false);
  const phase = loading ? "loading" : failed ? "error" : active.length ? "ready" : "empty";
  return { documents: active, phase } as const;
}
